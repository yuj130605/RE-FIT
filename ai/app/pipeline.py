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

    def find_similar_items_and_snaps(self, embedding: List[float], top_k: int = 5) -> Dict:
        """Step 2: 유사 아이템 찾기 + 관련 스냅 연결"""
        self._load_data()
        
        # 1. 카테고리 감지
        first_res = self.db.search_reference(embedding, k=1)
        if not first_res:
            return {"embeddedVector": embedding, "matchedMusinsaItems": []}
            
        detected_category = first_res[0].get('category', 'Unknown')
        
        # 2. 동일 카테고리 내 유사 아이템 검색
        similar_items = self.db.search_reference(
            embedding=embedding,
            k=top_k,
            category_filter=detected_category
        )
        
        matched_musinsa_items = []
        
        for item in similar_items:
            goods_no = str(item.get('goods_no', ''))
            related_snaps = []
            
            snap_ids = self.product_to_snaps.get(goods_no, [])
            for sid in snap_ids:
                if sid in self.snap_index:
                    related_snaps.append(self.snap_index[sid])
            
            matched_musinsa_items.append({
                "similarity": item.get('similarity', 0.0),
                "musinsaItem": {
                    "goods_no": item.get('goods_no'),
                    "brand": item.get('brand'),
                    "name": item.get('name'),
                    "price": item.get('price'),
                    "category": item.get('category'),
                    "image_url": item.get('image_url')
                },
                "relatedSnaps": related_snaps
            })
            
        return {
            "embeddedVector": embedding,
            "matchedMusinsaItems": matched_musinsa_items
        }

    def recommend_replacements(self, snaps: List[Dict], input_category: str, top_k: int = 3) -> List[Dict]:
        """Step 3: 스냅 기반 대체 매물 추천"""
        response_list = []
        
        for snap in snaps:
            snap_id = snap.get('snap_id')
            recommended_items = []
            
            for product in snap.get('products', []):
                cat_full = product.get('category', '')
                cat_root = cat_full.split('>')[0].strip() if cat_full else 'Unknown'
                
                if cat_root == input_category:
                    continue
                
                img_url = product.get('image_url')
                if not img_url:
                    continue
                    
                emb_res = self.process_image(img_url)
                if not emb_res['embedding']:
                    continue
                
                market_results = self.db.search_market(embedding=emb_res['embedding'], k=top_k)
                
                for m_item in market_results:
                    recommended_items.append({
                        "category": cat_root,
                        "marketId": m_item.get('id'),
                        "similarity": m_item.get('similarity'),
                        "marketItem": {
                            "goods_no": m_item.get('goods_no'),
                            "name": m_item.get('name'),
                            "brand": m_item.get('brand'),
                            "price": m_item.get('price'),
                            "is_selling": m_item.get('is_selling')
                        }
                    })
            
            if recommended_items:
                response_list.append({
                    "snapId": snap_id,
                    "recommendedItems": recommended_items
                })
                
        return response_list
