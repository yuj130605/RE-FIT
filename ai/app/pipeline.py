"""
Fashion AI Pipeline
- 배경 제거 (BRIA-RMBG)
- CLIP 임베딩 (Fashion-CLIP)
- 유사 상품 및 스냅 검색 (Step 2)
- 코디 기반 매물 추천 (Step 3)
"""
import logging
import json
import os
from io import BytesIO
from typing import List, Dict, Optional, Union
import requests
from PIL import Image
import numpy as np
import torch
from torchvision import transforms
from transformers import AutoModelForImageSegmentation, CLIPProcessor, CLIPModel

from app.database import VectorStore
from app.config import get_settings, Settings

logger = logging.getLogger(__name__)


class FashionPipeline:
    """AI 파이프라인 통합 클래스"""
    
    def __init__(self, db: VectorStore, settings: Settings = None):
        self.db = db
        self.settings = settings or get_settings()
        self.device = self.settings.DEVICE
        
        # 모델 (Lazy Loading)
        self.rmbg_model = None
        self.rmbg_transform = None
        self.clip_model = None
        self.clip_processor = None
        
        # 데이터 (Lazy Loading)
        self.musinsa_snaps = []
        self.snap_index = {}
        self.product_to_snaps = {}
        self.data_loaded = False

    def _load_models(self):
        """AI 모델 로드"""
        if self.rmbg_model and self.clip_model:
            return

        try:
            logger.info(f"AI 모델 로딩 중... Device: {self.device}")
            
            # 1. BRIA-RMBG
            self.rmbg_model = AutoModelForImageSegmentation.from_pretrained(
                self.settings.RMBG_MODEL_NAME,
                trust_remote_code=True
            ).to(self.device).eval()
            
            self.rmbg_transform = transforms.Compose([
                transforms.Resize((1024, 1024)),
                transforms.ToTensor(),
                transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
            ])
            
            # 2. Fashion-CLIP
            self.clip_model = CLIPModel.from_pretrained(
                self.settings.CLIP_MODEL_NAME
            ).to(self.device).eval()
            
            self.clip_processor = CLIPProcessor.from_pretrained(
                self.settings.CLIP_MODEL_NAME
            )
            
            logger.info("AI 모델 로드 완료")
        except Exception as e:
            logger.error(f"모델 로드 실패: {e}")
            raise e

    def _load_data(self):
        """스냅 데이터 및 인덱스 로드"""
        if self.data_loaded:
            return

        try:
            snaps_path = os.path.join(self.settings.DATA_PATH, "musinsa_ref", "snaps.json")
            logger.info(f"데이터 로딩 중: {snaps_path}")
            
            if not os.path.exists(snaps_path):
                logger.warning(f"데이터 파일을 찾을 수 없습니다: {snaps_path}")
                return

            with open(snaps_path, 'r', encoding='utf-8') as f:
                self.musinsa_snaps = json.load(f)
            
            # 인덱싱 (Step 2 Logic)
            self.snap_index = {snap['snap_id']: snap for snap in self.musinsa_snaps}
            self.product_to_snaps = {}
            
            for snap in self.musinsa_snaps:
                snap_id = snap['snap_id']
                for product in snap.get('products', []):
                    goods_no = str(product.get('goods_no'))
                    if goods_no not in self.product_to_snaps:
                        self.product_to_snaps[goods_no] = []
                    if snap_id not in self.product_to_snaps[goods_no]:
                        self.product_to_snaps[goods_no].append(snap_id)
            
            self.data_loaded = True
            logger.info(f"데이터 로드 완료: 스냅 {len(self.snap_index)}개, 상품 인덱스 {len(self.product_to_snaps)}개")
            
        except Exception as e:
            logger.error(f"데이터 로드 실패: {e}")

    def load_image(self, image_input: Union[str, Image.Image]) -> Optional[Image.Image]:
        try:
            if isinstance(image_input, str):
                if image_input.startswith(('http://', 'https://')):
                    response = requests.get(image_input, timeout=10)
                    response.raise_for_status()
                    image = Image.open(BytesIO(response.content)).convert("RGB")
                else:
                    if not os.path.exists(image_input):
                        return None
                    image = Image.open(image_input).convert("RGB")
            else:
                image = image_input.convert("RGB")
            return image
        except Exception as e:
            logger.error(f"이미지 로드 실패: {e}")
            return None

    @torch.no_grad()
    def remove_background(self, image: Image.Image) -> Optional[Image.Image]:
        self._load_models()
        if image is None:
            return None
        try:
            orig_size = image.size
            input_tensor = self.rmbg_transform(image).unsqueeze(0).to(self.device)
            preds = self.rmbg_model(input_tensor)
            if isinstance(preds, (list, tuple)):
                preds = preds[0]
            if isinstance(preds, (list, tuple)):
                preds = preds[0]
            mask = preds.squeeze().sigmoid().cpu().numpy()
            mask_pil = Image.fromarray((mask * 255).astype(np.uint8)).resize(orig_size, Image.BILINEAR)
            bg = Image.new('RGB', orig_size, (255, 255, 255))
            bg.paste(image, mask=mask_pil)
            return bg
        except Exception as e:
            logger.error(f"배경 제거 오류: {e}")
            return None

    @torch.no_grad()
    def get_embedding(self, image: Image.Image) -> Optional[List[float]]:
        self._load_models()
        if image is None:
            return None
        try:
            inputs = self.clip_processor(images=image, return_tensors="pt", padding=True).to(self.device)
            features = self.clip_model.get_image_features(**inputs)
            features = features / features.norm(dim=-1, keepdim=True)
            return features.cpu().numpy()[0].tolist()
        except Exception as e:
            logger.error(f"임베딩 생성 오류: {e}")
            return None

    def process_image(self, image_input: Union[str, Image.Image]) -> Dict:
        """분석 파이프라인 진입점"""
        result = {"processed_image": None, "embedding": None, "error": None}
        img = self.load_image(image_input)
        if img is None:
            result["error"] = "Image load failed"
            return result
        
        bg_removed = self.remove_background(img) or img
        embedding = self.get_embedding(bg_removed)
        
        if embedding is None:
            result["error"] = "Embedding failed"
            return result
            
        result["processed_image"] = bg_removed
        result["embedding"] = embedding
        return result

    def find_similar_items_and_snaps(
        self, 
        embedding: List[float], 
        major_category: Optional[str] = None,
        sub_category: Optional[str] = None,
        top_k: int = 5
    ) -> Dict:
        """Step 2: 유사 아이템 찾기 + 관련 스냅 연결 (카테고리 필터링 지원)"""
        self._load_data()
        
        # 카테고리가 지정되지 않은 경우, 자동 감지
        if not major_category:
            first_res = self.db.search_reference(embedding, k=1)
            if not first_res:
                return {"embeddedVector": embedding, "matchedMusinsaItems": []}
            major_category = first_res[0].get('category', 'Unknown')
        
        # 카테고리 필터링을 적용한 유사 아이템 검색
        similar_items = self.db.search_reference(
            embedding=embedding,
            k=top_k,
            major_category=major_category,
            sub_category=sub_category
        )
        
        matched_musinsa_items = []
        
        for rank, item in enumerate(similar_items, start=1):
            # 디버그: item 내용 출력
            logger.info(f"[DEBUG] rank={rank}, item keys={item.keys()}, item={item}")
            
            similarity_score = item.get('similarity', 0.0)
            
            # 첫 번째 아이템(Top 1)은 항상 유지, 나머지는 유사도 > 0.5인 경우만 포함
            if rank > 1 and similarity_score <= 0.5:
                logger.info(f"[DEBUG] rank={rank}, similarity={similarity_score} <= 0.5, 제외됨")
                continue
            
            # 메타데이터의 goods_no 우선 사용, 없으면 id에서 추출
            goods_no = str(item.get('goods_no', ''))
            logger.info(f"[DEBUG] goods_no from metadata: '{goods_no}'")
            
            if not goods_no:
                item_id = str(item.get('id', ''))
                goods_no = item_id.replace('m_', '') if item_id.startswith('m_') else ''
                logger.info(f"[DEBUG] goods_no from id: '{goods_no}'")
            
            matched_musinsa_items.append({
                "musinsaProductId": int(goods_no) if goods_no.isdigit() else 0,
                "similarityScore": round(similarity_score, 4),
                "rank": len(matched_musinsa_items) + 1  # 필터링 후 순위 재할당
            })
            
        return {
            "embeddedVector": embedding,
            "matchedMusinsaItems": matched_musinsa_items
        }

    def recommend_market_items_by_snaps(self, snaps: List, limit: int = 3) -> Dict:
        """Step 3: 스냅 기반 대체 매물 추천"""
        recommendations = []
        
        for snap in snaps:
            snap_id = snap.snap_id
            recommended_items = []
            
            for musinsa_item in snap.musinsa_items:
                goods_no = str(musinsa_item.musinsa_product_id)
                major_cat = musinsa_item.major_category
                sub_cat = musinsa_item.sub_category
                
                # 1. reference_items에서 임베딩 조회
                embedding = self.db.get_reference_embedding(goods_no)
                if embedding is None:
                    logger.warning(f"Embedding not found for goods_no: {goods_no}")
                    continue
                
                # 2. 카테고리 필터링하여 market_items 검색 (자기 자신 제외)
                market_results = self.db.search_market(
                    embedding=embedding,
                    k=limit,
                    major_category=major_cat,
                    sub_category=sub_cat,
                    exclude_goods_no=musinsa_item.musinsa_product_id
                )
                
                # 3. ReplaceItem 리스트 생성
                replace_items = []
                for item in market_results:
                    clothes_id_str = str(item.get("id", "0")).replace("u_", "")
                    replace_items.append({
                        "clothes_id": int(clothes_id_str) if clothes_id_str.isdigit() else 0,
                        "similarity_score": round(item.get("similarity", 0.0), 4)
                    })
                
                if replace_items:
                    recommended_items.append({
                        "musinsa_product_id": musinsa_item.musinsa_product_id,
                        "replace_items": replace_items
                    })
            
            if recommended_items:
                recommendations.append({
                    "snap_id": snap_id,
                    "recommended_items": recommended_items
                })
        
        return {"recommendations": recommendations}


