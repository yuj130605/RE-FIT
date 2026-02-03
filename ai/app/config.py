"""
환경 설정 관리
"""
from pathlib import Path
from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """애플리케이션 설정."""
    
    # 서버 설정
    APP_NAME: str = "Re-Fit AI Server"
    DEBUG: bool = True

    # 외부 서비스 URL (.env에서 필수 설정)
    BACKEND_BASE_URL: str = "" 

    # 경로 설정 (자동 설정됨)
    CHROMA_DB_PATH: str = ""
    DATA_PATH: str = ""
    
    # AI 모델 설정
    RMBG_MODEL_NAME: str = "briaai/RMBG-1.4"
    CLIP_MODEL_NAME: str = "patrickjohncyh/fashion-clip"
    
    # Device 설정 (EC2 환경: cpu)
    DEVICE: str = "cpu"

    # Gemini API 설정
    GEMINI_API_KEY: str = ""
    GEMINI_IMAGE_MODEL: str = ""
    
    # AWS S3 설정
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = ""
    S3_BUCKET: str = ""
    S3_PREFIX: str = ""
    
    @field_validator("CHROMA_DB_PATH", mode="before")
    @classmethod
    def set_chroma_path(cls, v):
        if not v:
            return str(Path(__file__).resolve().parent.parent / "chromadb_bgrm")
        return v
    
    @field_validator("DATA_PATH", mode="before")
    @classmethod
    def set_data_path(cls, v):
        if not v:
            return str(Path(__file__).resolve().parent.parent / "data")
        return v
    
    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    """설정 싱글톤"""
    return Settings()
