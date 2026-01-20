"""
Chroma DB 기반 무신사 도감 파이프라인
- FAISS 대신 Chroma DB 사용
- URL 기반 이미지 로딩
- 메타데이터 필터링 지원
"""

import os
import json
import requests
from io import BytesIO
from typing import List, Dict, Optional
from tqdm import tqdm

import torch
import numpy as np
from PIL import Image
import torch.nn as nn

# Transformers
from transformers import SegformerImageProcessor, AutoModelForSemanticSegmentation
from transformers import CLIPProcessor, CLIPModel

# Chroma DB
import chromadb


# ============================================================
# 1. 설정 및 모델 로드
# ============================================================

# GPU 설정
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Device: {device}")

# Segmentation 모델
SEG_MODEL_NAME = "mattmdjaga/segformer_b0_clothes"
seg_processor = SegformerImageProcessor.from_pretrained(SEG_MODEL_NAME)
seg_model = AutoModelForSemanticSegmentation.from_pretrained(SEG_MODEL_NAME).to(device)
print(f"Segmentation 모델 로드 완료: {SEG_MODEL_NAME}")

# Fashion-CLIP 모델
CLIP_MODEL_NAME = "patrickjohncyh/fashion-clip"
clip_model = CLIPModel.from_pretrained(CLIP_MODEL_NAME).to(device)
clip_processor = CLIPProcessor.from_pretrained(CLIP_MODEL_NAME)
print(f"Fashion-CLIP 모델 로드 완료: {CLIP_MODEL_NAME}")

# Segmentation 클래스 라벨
CLASS_LABELS = {
    0: "Background", 1: "Hat", 2: "Hair", 3: "Sunglasses",
    4: "Upper-clothes", 5: "Skirt", 6: "Dress", 7: "Coat",
    8: "Socks", 9: "Pants", 10: "Jumpsuits", 11: "Scarf",
    12: "Left-leg", 13: "Right-leg", 14: "Left-shoe", 15: "Right-shoe",
    16: "Bag", 17: "Face"
}

CATEGORY_MAPPING = {
    "top": [4, 7],      # Upper-clothes, Coat
    "bottom": [5, 9],   # Skirt, Pants
    "full": [6, 10],    # Dress, Jumpsuits
    "accessory": [1, 3, 8, 11, 16],
    "shoes": [14, 15]
}

PALETTE = np.array([
    [0, 0, 0], [255, 0, 0], [0, 255, 0], [0, 0, 255],
    [255, 255, 0], [255, 0, 255], [0, 255, 255], [128, 0, 0],
    [0, 128, 0], [0, 0, 128], [128, 128, 0], [128, 0, 128],
    [0, 128, 128], [64, 0, 0], [0, 64, 0], [0, 0, 64],
    [64, 64, 0], [255, 128, 0]
], dtype=np.uint8)


# ============================================================
# 2. 이미지 로딩 (URL 전용)
# ============================================================

def load_image_from_url(url: str) -> Optional[Image.Image]:
    """URL에서 이미지를 다운로드하여 PIL Image로 반환"""
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        image = Image.open(BytesIO(response.content)).convert("RGB")
        return image
    except Exception as e:
        print(f"[Image Load Error] {url}: {e}")
        return None


# ============================================================
# 3. Segmentation & Detection
# ============================================================

def segment_clothes(image: Image.Image) -> Dict:
    """이미지에서 의류 영역을 segmentation"""
    inputs = seg_processor(images=image, return_tensors="pt").to(device)
    
    with torch.no_grad():
        outputs = seg_model(**inputs)
        logits = outputs.logits.cpu()
    
    upsampled_logits = nn.functional.interpolate(
        logits,
        size=image.size[::-1],
        mode="bilinear",
        align_corners=False
    )
    
    pred_seg = upsampled_logits.argmax(dim=1)[0].numpy()
    colored_mask = PALETTE[pred_seg]
    
    unique_classes = np.unique(pred_seg)
    detected_classes = [
        {"id": int(c), "name": CLASS_LABELS.get(c, "Unknown")}
        for c in unique_classes if c != 0
    ]
    
    return {
        "image": image,
        "segmentation": pred_seg,
        "colored_mask": colored_mask,
        "detected_classes": detected_classes
    }


def detect_main_items(segmentation: np.ndarray) -> Dict:
    """Segmentation 맵에서 Main Item 감지"""
    total_pixels = segmentation.size
    
    class_areas = {}
    for class_id in range(len(CLASS_LABELS)):
        if class_id == 0:
            continue
        pixel_count = (segmentation == class_id).sum()
        if pixel_count > 0:
            ratio = pixel_count / total_pixels
            class_areas[class_id] = {
                'id': class_id,
                'name': CLASS_LABELS[class_id],
                'pixels': int(pixel_count),
                'ratio': float(ratio),
                'percentage': f"{ratio * 100:.1f}%"
            }
    
    def find_main_in_category(category_ids):
        items = [class_areas[cid] for cid in category_ids if cid in class_areas]
        return max(items, key=lambda x: x['ratio']) if items else None
    
    main_top = find_main_in_category(CATEGORY_MAPPING['top'])
    main_bottom = find_main_in_category(CATEGORY_MAPPING['bottom'])
    main_full = find_main_in_category(CATEGORY_MAPPING['full'])
    
    if main_full and main_full['ratio'] > 0.1:
        outfit_type = 'full'
    elif main_top and main_bottom:
        outfit_type = 'top_bottom'
    elif main_top:
        outfit_type = 'top_only'
    elif main_bottom:
        outfit_type = 'bottom_only'
    else:
        outfit_type = 'unknown'
    
    return {
        'main_top': main_top,
        'main_bottom': main_bottom,
        'main_full': main_full,
        'outfit_type': outfit_type,
        'all_items': sorted(class_areas.values(), key=lambda x: x['ratio'], reverse=True)
    }


# ============================================================
# 4. 이미지 추출 (Masking & Cropping)
# ============================================================

def extract_main_region(image: Image.Image, segmentation: np.ndarray, 
                        main_item_class_id: int, padding: int = 10) -> Image.Image:
    """지정된 클래스 ID 영역만 추출 (배경은 흰색)"""
    mask = (segmentation == main_item_class_id).astype(np.uint8) * 255
    
    if mask.sum() == 0:
        return image
    
    mask_image = Image.fromarray(mask, mode="L")
    white_bg = Image.new("RGB", image.size, (255, 255, 255))
    masked_image = Image.composite(image, white_bg, mask_image)
    
    bbox = mask_image.getbbox()
    if bbox:
        left, upper, right, lower = bbox
        left = max(0, left - padding)
        upper = max(0, upper - padding)
        right = min(image.width, right + padding)
        lower = min(image.height, lower + padding)
        return masked_image.crop((left, upper, right, lower))
    
    return masked_image


# ============================================================
# 5. CLIP 임베딩 생성
# ============================================================

def get_embedding_from_image(image: Image.Image) -> Optional[np.ndarray]:
    """PIL Image에서 CLIP 임베딩 추출"""
    try:
        if image.size[0] < 10 or image.size[1] < 10:
            return None
        
        inputs = clip_processor(images=image, return_tensors="pt").to(device)
        
        with torch.no_grad():
            embedding = clip_model.get_image_features(**inputs)
            embedding = embedding / embedding.norm(dim=-1, keepdim=True)
        
        return embedding.cpu().numpy().flatten()
    except Exception as e:
        print(f"[Embedding Error] {e}")
        return None


# ============================================================
# 6. 통합 파이프라인
# ============================================================

def process_image_pipeline(image_url: str, target_category: Optional[str] = None) -> Optional[Dict]:
    """URL에서 이미지 로드 → Segmentation → Embedding 추출"""
    
    # 1. 이미지 로드
    image = load_image_from_url(image_url)
    if image is None:
        return None
    
    # 2. Segmentation
    try:
        seg_result = segment_clothes(image)
        detection = detect_main_items(seg_result['segmentation'])
    except Exception as e:
        print(f"[Pipeline Error] Segmentation 실패: {e}")
        return None
    
    # 3. Main Item 선정
    main_item = None
    
    if target_category:
        if target_category in ['top', 'upper']:
            main_item = detection['main_top']
        elif target_category in ['bottom', 'lower', 'pants', 'skirt']:
            main_item = detection['main_bottom']
        elif target_category in ['full', 'dress', 'onepiece']:
            main_item = detection['main_full']
    
    if main_item is None:
        if detection['main_full']:
            main_item = detection['main_full']
        elif detection['main_top']:
            main_item = detection['main_top']
        elif detection['main_bottom']:
            main_item = detection['main_bottom']
        elif detection['all_items']:
            main_item = detection['all_items'][0]
    
    # 4. 추출 & 임베딩
    if main_item:
        cropped_image = extract_main_region(
            seg_result['image'],
            seg_result['segmentation'],
            main_item['id']
        )
        embedding = get_embedding_from_image(cropped_image)
    else:
        cropped_image = seg_result['image']
        embedding = get_embedding_from_image(seg_result['image'])
    
    return {
        'original_image': seg_result['image'],
        'cropped_image': cropped_image,
        'main_item_info': main_item,
        'embedding': embedding,
        'detection_info': detection
    }


# ============================================================
# 7. Chroma DB 관리
# ============================================================

def init_chromadb(db_path: str = "./chroma_db") -> tuple:
    """Chroma DB 초기화 및 컬렉션 생성"""
    client = chromadb.PersistentClient(path=db_path)
    
    # 무신사 도감 컬렉션
    reference_items = client.get_or_create_collection(
        name="reference_items",
        metadata={"description": "무신사 상품 임베딩 (카탈로그)"}
    )
    
    print(f"Chroma DB 초기화 완료: {db_path}")
    print(f"  - reference_items: {reference_items.count()}개 아이템")
    
    return client, reference_items


def load_musinsa_snaps(json_path: str) -> List[Dict]:
    """snaps.json에서 상품 데이터 로드 (중복 제거)"""
    with open(json_path, 'r', encoding='utf-8') as f:
        snaps = json.load(f)
    
    # 상품 추출 및 snap_id 연결
    products_dict = {}  # goods_no -> product data
    
    for snap in snaps:
        snap_id = snap['snap_id']
        for product in snap.get('products', []):
            goods_no = str(product.get('goods_no', ''))
            if not goods_no:
                continue
            
            if goods_no not in products_dict:
                products_dict[goods_no] = {
                    'goods_no': goods_no,
                    'name': product.get('name', ''),
                    'brand': product.get('brand', ''),
                    'category': product.get('category', ''),
                    'price': product.get('price', 0),
                    'image_url': product.get('image_url', ''),
                    'snap_ids': []
                }
            
            products_dict[goods_no]['snap_ids'].append(snap_id)
    
    products = list(products_dict.values())
    print(f"상품 로드 완료: {len(products)}개 (중복 제거)")
    
    return products


def get_category_label(category_str: str) -> str:
    """카테고리 문자열에서 대분류 추출"""
    if not isinstance(category_str, str):
        return "Other"
    
    root = category_str.split('>')[0].strip()
    
    if '모자' in category_str:
        return '모자'
    if root in ['상의', '바지', '신발', '아우터', '원피스/스커트']:
        return root
    
    return 'Other'


def get_target_category(label: str) -> Optional[str]:
    """카테고리 라벨을 Segmentation 타겟으로 변환"""
    mapping = {
        '상의': 'top',
        '아우터': 'top',
        '바지': 'bottom',
        '원피스/스커트': 'full',
        '신발': 'shoes'
    }
    return mapping.get(label)


# ============================================================
# 8. 메인 실행 함수
# ============================================================

def embed_and_store_products(
    products: List[Dict],
    collection,
    batch_size: int = 100,
    max_items: Optional[int] = None
) -> Dict:
    """상품 임베딩 생성 후 Chroma DB에 저장"""
    
    if max_items:
        products = products[:max_items]
    
    success_count = 0
    fail_count = 0
    
    for product in tqdm(products, desc="임베딩 생성"):
        goods_no = product['goods_no']
        image_url = product['image_url']
        
        if not image_url:
            fail_count += 1
            continue
        
        # 카테고리 기반 타겟 설정
        category_label = get_category_label(product['category'])
        target_cat = get_target_category(category_label)
        
        # 파이프라인 실행
        result = process_image_pipeline(image_url, target_category=target_cat)
        
        if result is None or result['embedding'] is None:
            fail_count += 1
            continue
        
        # Chroma DB에 저장
        try:
            collection.upsert(
                ids=[f"m_{goods_no}"],
                embeddings=[result['embedding'].tolist()],
                metadatas=[{
                    "goods_no": goods_no,
                    "name": product['name'][:200],  # 길이 제한
                    "brand": product['brand'],
                    "category": category_label,
                    "price": int(product['price']),
                    "snap_ids": ",".join(product['snap_ids'][:10])  # 최대 10개
                }]
            )
            success_count += 1
        except Exception as e:
            print(f"[DB Error] {goods_no}: {e}")
            fail_count += 1
    
    print(f"\n임베딩 완료: 성공 {success_count}개, 실패 {fail_count}개")
    print(f"Chroma DB 총 아이템: {collection.count()}개")
    
    return {"success": success_count, "failed": fail_count}


def search_similar_products(
    query_image_url: str,
    collection,
    k: int = 5,
    category_filter: Optional[str] = None
) -> Dict:
    """유사 상품 검색"""
    
    # Query 임베딩 생성
    result = process_image_pipeline(query_image_url)
    if result is None or result['embedding'] is None:
        return {"error": "쿼리 이미지 처리 실패"}
    
    query_embedding = result['embedding'].tolist()
    
    # 필터 조건
    where_filter = None
    if category_filter:
        where_filter = {"category": category_filter}
    
    # Chroma DB 검색
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=k,
        where=where_filter,
        include=["metadatas", "distances"]
    )
    
    # 결과 정리
    similar_products = []
    for i, (id_, metadata, distance) in enumerate(zip(
        results['ids'][0],
        results['metadatas'][0],
        results['distances'][0]
    )):
        similar_products.append({
            "rank": i + 1,
            "id": id_,
            "similarity": 1 - distance,  # 거리 → 유사도 변환
            **metadata
        })
    
    return {
        "query_image": query_image_url,
        "similar_products": similar_products
    }


# ============================================================
# 9. CLI 실행
# ============================================================

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Chroma DB Fashion Pipeline")
    parser.add_argument("--test", action="store_true", help="테스트 모드 (샘플 3개)")
    parser.add_argument("--embed-all", action="store_true", help="전체 임베딩 생성")
    parser.add_argument("--search", type=str, help="검색할 이미지 URL")
    parser.add_argument("--db-path", type=str, default="./chroma_db", help="Chroma DB 경로")
    parser.add_argument("--data-path", type=str, default="./data/musinsa_ref/snaps.json", help="snaps.json 경로")
    
    args = parser.parse_args()
    
    # Chroma DB 초기화
    client, ref_collection = init_chromadb(args.db_path)
    
    if args.test:
        print("\n=== 테스트 모드 ===")
        products = load_musinsa_snaps(args.data_path)
        embed_and_store_products(products, ref_collection, max_items=3)
        
    elif args.embed_all:
        print("\n=== 전체 임베딩 모드 ===")
        products = load_musinsa_snaps(args.data_path)
        embed_and_store_products(products, ref_collection)
        
    elif args.search:
        print("\n=== 검색 모드 ===")
        results = search_similar_products(args.search, ref_collection)
        print(json.dumps(results, ensure_ascii=False, indent=2))
        
    else:
        print("사용법:")
        print("  테스트: python chromadb_fashion_pipeline.py --test")
        print("  전체 임베딩: python chromadb_fashion_pipeline.py --embed-all")
        print("  검색: python chromadb_fashion_pipeline.py --search <이미지URL>")
