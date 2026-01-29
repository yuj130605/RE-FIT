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

# Face swap prompt template
FACE_SWAP_PROMPT = """
Based on the 3D model in the first image, re-sculpt the facial geometry and hair mesh to capture the likeness and features of the person in the second image. Apply the exact same stylized shaders, materials, and rendering techniques from the first image onto this new geometry.

Composition & Framing Requirements:
- The character must be perfectly centered in the frame (horizontal and vertical center alignment)
- Render a full-body shot with the entire character visible from head to toe
- Ensure no parts of the body are cropped, cut off, or out of frame (especially feet and head)
- Maintain consistent margins around the character to allow full visibility

Character Consistency Requirements:
- The final image must look like the character from the first image, shown full-body
- Use only the facial features and hairstyle from the second image
- Maintain the exact same pose, outfit, body proportions, and scale from the first image
- Do NOT alter limb length, body placement, or stance

Style & Quality Requirements:
- Keep the original 3D game character art style strictly consistent
- No photorealistic elements, no realistic skin textures
- Clean, sharp, noiseless render with no motion blur
- Neutral, studio-style background with no distractions

Rendering Constraints:
- Camera should be positioned straight-on, eye-level, orthographic or neutral perspective
- Avoid dynamic angles, zoom-ins, or cinematic framing
- Prioritize clear, complete character presentation over dramatic composition
"""



class AvatarService:
    """Gemini 기반 아바타 얼굴 합성 서비스"""
    
    def __init__(self, api_key: Optional[str] = None):
        self.settings = get_settings()
        self.api_key = api_key or self.settings.GEMINI_API_KEY
        
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not found in environment")
        
        self.client = genai.Client(api_key=self.api_key)
        # 아바타 생성은 고품질 이미지가 필요하므로 Gemini 3 Pro Image 사용
        self.model_id = "gemini-3-pro-image-preview"
        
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
        
        logger.info(f"AvatarService initialized with model: {self.model_id}")
    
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
        user_id: int
    ) -> str:
        """표준 아바타에 사용자 얼굴 합성
        
        Args:
            user_image_base64: 사용자 사진 Base64 인코딩 문자열
            gender: 성별 ("M" / "F")
            body_type_id: 체형 ID (1-5)
            user_id: 사용자 ID (파일명 생성용)
        
        Returns:
            생성된 아바타 이미지 경로
        """
        logger.info(f"Starting face swap for user {user_id}: gender={gender}, body_type={body_type_id}")
        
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
        
        # 3. Call Gemini API: 이미지 먼저, 프롬프트 나중 (Gemini 권장사항)
        try:
            response = self.client.models.generate_content(
                model=self.model_id,
                contents=[
                    base_avatar,
                    user_photo,
                    {"text": FACE_SWAP_PROMPT}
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
