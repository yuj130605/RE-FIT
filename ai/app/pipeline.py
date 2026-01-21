"""
AI 파이프라인 - 이미지 분석 및 임베딩 생성
기존 chromadb_fashion_pipeline.py 로직 기반
"""
from typing import Dict, List, Optional
import numpy as np
from PIL import Image
import requests
from io import BytesIO

from app.config import get_settings



class ImagePipeline:
    """이미지 분석 파이프라인 (Segmentation + CLIP)"""
    
    # 클래스 라벨
    CLASS_LABELS = {
        0: "Background", 1: "Hat", 2: "Hair", 3: "Sunglasses",
        4: "Upper-clothes", 5: "Skirt", 6: "Dress", 7: "Coat",
        8: "Socks", 9: "Pants", 10: "Jumpsuits", 11: "Scarf",
        12: "Left-leg", 13: "Right-leg", 14: "Left-shoe", 15: "Right-shoe",
        16: "Bag", 17: "Face"
    }
    
    CATEGORY_MAPPING = {
        "top": [4, 7],
        "bottom": [5, 9],
        "full": [6, 10],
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
    
    def __init__(self):
        self.settings = get_settings()
        self.device = None
        self.seg_model = None
        self.seg_processor = None
        self.clip_model = None
        self.clip_processor = None
        self._loaded = False
    
    def load_models(self) -> bool:
        """모델 로딩 (서버 시작 시 한번만 호출)"""
        try:
            import torch
            import torch.nn as nn
            
            from transformers import (
                SegformerImageProcessor, 
                AutoModelForSemanticSegmentation,
                CLIPProcessor, 
                CLIPModel
            )
            
            # torch, nn을 인스턴스 변수로 저장 (다른 메서드에서 사용)
            self.torch = torch
            self.nn = nn
            
            # Device 설정
            self.device = self.settings.DEVICE if torch.cuda.is_available() else "cpu"
            print(f"Device: {self.device}")
            
            # Segmentation 모델
            print(f"Loading {self.settings.SEG_MODEL_NAME}...")
            self.seg_processor = SegformerImageProcessor.from_pretrained(self.settings.SEG_MODEL_NAME)
            self.seg_model = AutoModelForSemanticSegmentation.from_pretrained(
                self.settings.SEG_MODEL_NAME
            ).to(self.device)
            
            # CLIP 모델
            print(f"Loading {self.settings.CLIP_MODEL_NAME}...")
            self.clip_processor = CLIPProcessor.from_pretrained(self.settings.CLIP_MODEL_NAME)
            self.clip_model = CLIPModel.from_pretrained(
                self.settings.CLIP_MODEL_NAME
            ).to(self.device)
            
            self._loaded = True
            print("모델 로딩 완료!")
            return True
            
        except Exception as e:
            print(f"모델 로딩 실패: {e}")
            return False
    
    def is_loaded(self) -> bool:
        """모델 로딩 상태"""
        return self._loaded
    
    def load_image_from_url(self, url: str) -> Optional[Image.Image]:
        """URL에서 이미지 로드"""
        try:
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            return Image.open(BytesIO(response.content)).convert("RGB")
        except Exception as e:
            print(f"[Image Load Error] {url}: {e}")
            return None
    
    def segment(self, image: Image.Image) -> Optional[np.ndarray]:
        """이미지 세그멘테이션"""
        if not self._loaded:
            return None
        
        try:
            inputs = self.seg_processor(images=image, return_tensors="pt").to(self.device)
            
            with self.torch.no_grad():
                outputs = self.seg_model(**inputs)
                logits = outputs.logits.cpu()
            
            upsampled = self.nn.functional.interpolate(
                logits,
                size=image.size[::-1],
                mode="bilinear",
                align_corners=False
            )
            
            return upsampled.argmax(dim=1)[0].numpy()
        except Exception as e:
            print(f"[Segmentation Error] {e}")
            return None
    
    def get_embedding(self, image: Image.Image) -> Optional[List[float]]:
        """CLIP 임베딩 추출"""
        if not self._loaded:
            return None
        
        try:
            if image.size[0] < 10 or image.size[1] < 10:
                return None
            
            inputs = self.clip_processor(images=image, return_tensors="pt").to(self.device)
            
            with self.torch.no_grad():
                embedding = self.clip_model.get_image_features(**inputs)
                embedding = embedding / embedding.norm(dim=-1, keepdim=True)
            
            return embedding.cpu().numpy().flatten().tolist()
        except Exception as e:
            print(f"[Embedding Error] {e}")
            return None
    
    def detect_main_items(self, segmentation: np.ndarray) -> List[Dict]:
        """세그멘테이션에서 주요 아이템 감지"""
        total_pixels = segmentation.size
        detected = []
        
        for class_id in range(len(self.CLASS_LABELS)):
            if class_id == 0:
                continue
            pixel_count = (segmentation == class_id).sum()
            if pixel_count > 0:
                ratio = float(pixel_count / total_pixels)
                detected.append({
                    "class_id": class_id,
                    "name": self.CLASS_LABELS[class_id],
                    "ratio": round(ratio, 4)
                })
        
        return sorted(detected, key=lambda x: x['ratio'], reverse=True)
    
    def extract_region(
        self, 
        image: Image.Image, 
        segmentation: np.ndarray, 
        class_id: int,
        padding: int = 10
    ) -> Image.Image:
        """특정 클래스 영역 추출 (배경 흰색)"""
        mask = (segmentation == class_id).astype(np.uint8) * 255
        
        if mask.sum() == 0:
            return image
        
        mask_img = Image.fromarray(mask, mode="L")
        white_bg = Image.new("RGB", image.size, (255, 255, 255))
        masked = Image.composite(image, white_bg, mask_img)
        
        bbox = mask_img.getbbox()
        if bbox:
            l, u, r, b = bbox
            l, u = max(0, l - padding), max(0, u - padding)
            r, b = min(image.width, r + padding), min(image.height, b + padding)
            return masked.crop((l, u, r, b))
        
        return masked
    
    def analyze(self, image_url: str, category: Optional[str] = None) -> Optional[Dict]:
        """전체 분석 파이프라인 실행"""
        # 1. 이미지 로드
        image = self.load_image_from_url(image_url)
        if image is None:
            return None
        
        # 2. 세그멘테이션
        segmentation = self.segment(image)
        if segmentation is None:
            return None
        
        # 3. 아이템 감지
        detected_items = self.detect_main_items(segmentation)
        
        # 4. 메인 아이템 선정
        main_item = detected_items[0] if detected_items else None
        
        # 5. 영역 추출 및 임베딩
        if main_item:
            cropped = self.extract_region(image, segmentation, main_item['class_id'])
            embedding = self.get_embedding(cropped)
        else:
            embedding = self.get_embedding(image)
        
        return {
            "detected_items": detected_items,
            "main_item": main_item,
            "embedding": embedding
        }
