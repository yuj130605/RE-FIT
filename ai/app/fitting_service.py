"""
Virtual Fitting Service using Gemini 3 Pro Image API
- Multi-clothing virtual try-on functionality
"""
import os
import logging
import uuid
import time
from pathlib import Path
from io import BytesIO
from typing import List, Optional

import boto3
from botocore.exceptions import ClientError

import httpx
from PIL import Image
from google import genai
from google.genai import types

from app.config import get_settings

logger = logging.getLogger(__name__)

# Output directory for fitting results
OUTPUT_DIR = Path(__file__).parent / "fitting_results"

# Virtual fitting prompt
FITTING_PROMPT = """
You are a virtual fashion stylist AI. Given an avatar image and multiple clothing item images, dress the avatar in these clothes.

Instructions:
1. The FIRST image is the base avatar - maintain this person's face, body shape, and pose
2. Each clothing item is preceded by a category label in [BRACKETS] (e.g., [TOP], [BOTTOM], [OUTER], [SHOES])
3. Layer the provided clothing appropriately based on their labeled category
4. **IMPORTANT**: If a clothing category is NOT provided (e.g., no [TOP] or [BOTTOM]), KEEP the avatar's ORIGINAL clothing for that part. Do NOT leave any body part nude.
5. Ensure the clothes fit naturally on the avatar's body proportions
6. Keep the avatar's face and hairstyle unchanged
7. Maintain consistent lighting and 3D game character art style
8. Output a single full-body image showing the dressed avatar

Technical: Clean 3D render, no noise, studio lighting, smooth textures.
"""


class FittingService:
    """Gemini 기반 가상 피팅 서비스"""
    
    def __init__(self, api_key: Optional[str] = None):
        self.settings = get_settings()
        self.api_key = api_key or self.settings.GEMINI_API_KEY
        
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not found in environment")
        
        self.client = genai.Client(api_key=self.api_key)
        self.model_id = self.settings.GEMINI_IMAGE_MODEL
        
        # Ensure output directory exists
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        
        # S3 클라이언트 초기화
        self.s3_client = None
        if self.settings.AWS_ACCESS_KEY_ID and self.settings.S3_BUCKET:
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=self.settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=self.settings.AWS_SECRET_ACCESS_KEY,
                region_name=self.settings.AWS_REGION
            )
            logger.info(f"S3 client initialized for bucket: {self.settings.S3_BUCKET}")
        
        logger.info(f"FittingService initialized with model: {self.model_id}")
    
    def load_image_from_url(self, url: str) -> Image.Image:
        """URL에서 이미지를 로드하여 PIL Image 객체로 반환
        
        - 지원되는 형식(JPEG, PNG, WEBP, HEIC, HEIF)은 그대로 반환
        - 지원되지 않는 형식은 JPEG로 자동 변환
        """
        response = httpx.get(url, timeout=30)
        response.raise_for_status()
        
        image_data = response.content
        img = Image.open(BytesIO(image_data))
        
        # 이미지 데이터 로드 (파일이 닫혀도 데이터 유지)
        img.load()
        
        # 지원되는 형식인지 확인
        supported_formats = {'JPEG', 'PNG', 'WEBP', 'HEIC', 'HEIF'}
        fmt = img.format.upper() if img.format else 'JPEG'
        
        if fmt not in supported_formats:
            logger.info(f"Converting unsupported format {fmt} to JPEG")
            if img.mode in ('RGBA', 'LA'):
                background = Image.new('RGB', img.size, (255, 255, 255))
                background.paste(img, mask=img.split()[-1])
                img = background
            else:
                img = img.convert('RGB')
            # 포맷 정보를 JPEG로 설정 (메타데이터상)
            img.format = 'JPEG'
            
        return img
    
    def upload_to_s3(self, image_bytes: BytesIO, s3_key: str) -> str:
        """S3에 이미지 업로드 후 URL 반환 (메모리에서 직접 업로드)"""
        if not self.s3_client:
            logger.warning("S3 client not configured")
            raise ValueError("S3 client not configured. Please set AWS credentials.")
        
        try:
            bucket = self.settings.S3_BUCKET
            full_key = f"{self.settings.S3_PREFIX}{s3_key}"
            
            image_bytes.seek(0)  # BytesIO 포인터를 처음으로
            self.s3_client.upload_fileobj(
                image_bytes,
                bucket,
                full_key,
                ExtraArgs={'ContentType': 'image/webp'}
            )
            
            s3_url = f"https://{bucket}.s3.{self.settings.AWS_REGION}.amazonaws.com/{full_key}"
            logger.info(f"Uploaded to S3: {s3_url}")
            return s3_url
        except ClientError as e:
            logger.error(f"S3 upload failed: {e}")
            raise
    
    def simulate_fitting(
        self,
        avatar_img_url: str,
        clothing_items: List[dict]  # [{"category": "TOP", "image_url": "..."}]
    ) -> str:
        """아바타에 여러 의류 가상 피팅
        
        Args:
            avatar_img_url: 아바타 이미지 URL
            clothing_items: 의류 아이템 목록 (category, image_url)
        
        Returns:
            생성된 피팅 결과 이미지 경로
        """
        logger.info(f"Starting virtual fitting with {len(clothing_items)} items")
        total_start = time.time()
        
        # 1. Load avatar image
        step_start = time.time()
        avatar_image = self.load_image_from_url(avatar_img_url)
        logger.info(f"[1/5] Loaded avatar image ({time.time() - step_start:.2f}s)")
        
        # 2. Load all clothing images
        step_start = time.time()
        clothing_images = []
        for item in clothing_items:
            img = self.load_image_from_url(item["image_url"])
            clothing_images.append((item["category"], img))
            logger.info(f"  - Loaded clothing: {item['category']}")
        logger.info(f"[2/5] All clothing loaded ({time.time() - step_start:.2f}s)")
        
        # 3. Build contents array: 이미지 먼저, 프롬프트 나중 (Gemini 권장사항)
        contents = [avatar_image]
        for category, img in clothing_images:
            contents.append(f"[{category}]")
            contents.append(img)
        contents.append(FITTING_PROMPT)
        
        # 4. Call Gemini API
        try:
            step_start = time.time()
            logger.info("[3/5] Calling Gemini API...")
            response = self.client.models.generate_content(
                model=self.model_id,
                contents=contents,
                config=types.GenerateContentConfig(
                    response_modalities=["IMAGE"],
                    image_config=types.ImageConfig(
                        aspect_ratio="9:16"
                    )
                )
            )
            logger.info(f"[3/5] Gemini API completed ({time.time() - step_start:.2f}s)")
            
            # 5. Extract and save generated image
            if response.parts:
                for part in response.parts:
                    if gemini_image := part.as_image():
                        step_start = time.time()
                        result_id = uuid.uuid4().hex[:8]
                        output_filename = f"fitting_{result_id}.webp"
                        
                        # Gemini Image -> PIL Image -> BytesIO (메모리)
                        if hasattr(gemini_image, '_pil_image'):
                            pil_image = gemini_image._pil_image
                        else:
                            # fallback: BytesIO 사용
                            img_buffer = BytesIO()
                            gemini_image.save(img_buffer)
                            img_buffer.seek(0)
                            pil_image = Image.open(img_buffer)
                        
                        # WebP로 변환하여 메모리에 저장
                        webp_buffer = BytesIO()
                        pil_image.save(webp_buffer, format="WEBP", quality=90)
                        logger.info(f"[4/5] Image converted to WebP ({time.time() - step_start:.2f}s)")
                        
                        # S3 직접 업로드
                        step_start = time.time()
                        s3_key = f"fittings/{output_filename}"
                        result_url = self.upload_to_s3(webp_buffer, s3_key)
                        logger.info(f"[5/5] Uploaded to S3 ({time.time() - step_start:.2f}s)")
                        
                        logger.info(f"✅ Total fitting time: {time.time() - total_start:.2f}s")
                        return result_url
            
            # No image in response
            logger.error("No image generated in response")
            if response.text:
                logger.error(f"Response text: {response.text}")
            raise ValueError("No image generated by Gemini API")
            
        except Exception as e:
            logger.error(f"Virtual fitting failed: {e}")
            raise


# Singleton instance (lazy initialization)
_fitting_service: Optional[FittingService] = None


def get_fitting_service() -> FittingService:
    """FittingService 싱글톤 반환"""
    global _fitting_service
    if _fitting_service is None:
        _fitting_service = FittingService()
    return _fitting_service
