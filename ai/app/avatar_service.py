"""
Avatar Generation Service using Gemini 3 Pro Image API
- Multi-image face swap functionality
"""
import os
import logging
import base64
from pathlib import Path
from io import BytesIO
from typing import Optional

import boto3
from botocore.exceptions import ClientError

import httpx
from PIL import Image
from google import genai
from google.genai import types

from app.config import get_settings

logger = logging.getLogger(__name__)

# Base avatars directory
AVATARS_DIR = Path(__file__).parent / "avatars"
OUTPUT_DIR = Path(__file__).parent / "generated_avatars"

# Prompt file paths (key = RealismLevel enum value)
PROMPTS_DIR = Path(__file__).parent / "prompts"
PROMPT_FILES = {
    1: PROMPTS_DIR / "pixel_art_prompt.txt",    # PIXEL_ART
    2: PROMPTS_DIR / "stylized_prompt.txt",     # STYLIZED (3D)
    3: PROMPTS_DIR / "realistic_prompt.txt",    # REALISTIC
}



class AvatarService:
    """Gemini 기반 아바타 얼굴 합성 서비스"""
    
    def __init__(self, api_key: Optional[str] = None):
        self.settings = get_settings()
        self.api_key = api_key or self.settings.GEMINI_API_KEY
        
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not found in environment")
        
        self.client = genai.Client(api_key=self.api_key)
        # 아바타 생성은 고품질 이미지가 필요하므로 Gemini 3 Pro Image 사용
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
        
        # Load prompts from files
        self.prompts = self._load_prompts()
        logger.info(f"AvatarService initialized with model: {self.model_id}")

    def _load_prompts(self) -> dict:
        """Load all prompts from files"""
        prompts = {}
        for style, path in PROMPT_FILES.items():
            try:
                if not path.exists():
                    logger.warning(f"Prompt file not found: {path}")
                    continue
                with open(path, "r", encoding="utf-8") as f:
                    prompts[style] = f.read().strip()
                logger.info(f"Loaded style {style} prompt from {path}")
            except Exception as e:
                logger.error(f"Failed to load style {style} prompt: {e}")
        return prompts
    
    def _get_prompt(self, style: int) -> str:
        """Get prompt for given realism level, fallback to REALISTIC (3)"""
        return self.prompts.get(style, self.prompts.get(3, ""))

    def get_base_avatar_path(self, gender: str, body_type_id: int) -> Path:
        """성별과 체형에 맞는 기본 아바타 경로 반환
        
        Args:
            gender: "MALE" or "FEMALE"
            body_type_id: 1-5 (SLIM, NORMAL, MUSCULAR, CHUBBY, OBESE)
        
        Returns:
            Path to the base avatar image
        """
        prefix = "M" if gender.upper() == "M" else "W"
        filename = f"{prefix}{int(body_type_id)}.png"
        avatar_path = AVATARS_DIR / filename
        
        if not avatar_path.exists():
            raise FileNotFoundError(f"Base avatar not found: {avatar_path}")
        
        return avatar_path
    
    def load_image_from_url(self, url: str) -> Image.Image:
        """URL에서 이미지 로드"""
        response = httpx.get(url, timeout=30)
        response.raise_for_status()
        return Image.open(BytesIO(response.content)).convert("RGB")
    
    def load_image_from_base64(self, base64_str: str, mime_type: str = "image/jpeg") -> dict:
        """Base64 문자열에서 inline_data 형식으로 반환"""
        return {
            "inline_data": {
                "mime_type": mime_type,
                "data": base64_str
            }
        }
    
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
    
    def swap_face(
        self,
        user_image_base64: str,
        gender: str,
        body_type_id: int,
        user_id: int,
        realism_level: int = 3
    ) -> str:
        """표준 아바타에 사용자 얼굴 합성
        
        Args:
            user_image_base64: 사용자 사진 Base64 인코딩 문자열
            gender: 성별 ("M" / "F")
            body_type_id: 체형 ID (1-5)
            user_id: 사용자 ID (파일명 생성용)
            realism_level: 실사도 레벨 (1=픽셀아트, 2=스타일, 3=실사)
        
        Returns:
            생성된 아바타 이미지 S3 URL
        """
        logger.info(f"Starting face swap for user {user_id}: gender={gender}, body_type={body_type_id}, realism_level={realism_level}")
        
        # 1. Load base avatar
        base_avatar_path = self.get_base_avatar_path(gender, body_type_id)
        # base avatar를 base64 inline_data로 변환
        with open(base_avatar_path, 'rb') as f:
            avatar_b64 = base64.b64encode(f.read()).decode('utf-8')
        base_avatar = {"inline_data": {"mime_type": "image/png", "data": avatar_b64}}
        logger.info(f"Loaded base avatar: {base_avatar_path}")
        
        # 2. Load user photo from Base64 (inline_data 형식)
        user_photo = self.load_image_from_base64(user_image_base64)
        logger.info(f"Loaded user photo from Base64")
        
        # 3. Get prompt based on realism level (각 레벨별 전용 프롬프트 사용)
        final_prompt = self._get_prompt(realism_level)
        logger.info(f"Using prompt for realism_level: {realism_level}")
        
        # 4. Call Gemini API: 이미지 먼저, 프롬프트 나중 (Gemini 권장사항)
        try:
            response = self.client.models.generate_content(
                model=self.model_id,
                contents=[
                    base_avatar,
                    user_photo,
                    {"text": final_prompt}
                ],
                config=types.GenerateContentConfig(
                    response_modalities=["IMAGE"],
                    image_config=types.ImageConfig(
                        aspect_ratio="9:16"
                    )
                )
            )
            
            # 4. Extract and save generated image
            if response.parts:
                for part in response.parts:
                    if gemini_image := part.as_image():
                        output_filename = f"avatar_user_{user_id}.webp"
                        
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
                        logger.info(f"Avatar image converted to WebP")
                        
                        # S3 직접 업로드
                        s3_key = f"avatars/{output_filename}"
                        return self.upload_to_s3(webp_buffer, s3_key)
            
            # No image in response
            logger.error("No image generated in response")
            if response.text:
                logger.error(f"Response text: {response.text}")
            raise ValueError("No image generated by Gemini API")
            
        except Exception as e:
            logger.error(f"Face swap failed: {e}")
            raise


# Singleton instance (lazy initialization)
_avatar_service: Optional[AvatarService] = None


def get_avatar_service() -> AvatarService:
    """AvatarService 싱글톤 반환"""
    global _avatar_service
    if _avatar_service is None:
        _avatar_service = AvatarService()
    return _avatar_service
