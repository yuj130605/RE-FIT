"""
환경 설정 관리
"""
from pathlib import Path
from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """애플리케이션 설정"""
    
    # 서버 설정
    APP_NAME: str = "Re-Fit AI Server"
    DEBUG: bool = True
    
    # 경로 설정
    CHROMA_DB_PATH: str = ""
    DATA_PATH: str = ""
    
    # AI 모델 설정
    SEG_MODEL_NAME: str = "mattmdjaga/segformer_b0_clothes"
    CLIP_MODEL_NAME: str = "patrickjohncyh/fashion-clip"
    
    # GPU 설정
    DEVICE: str = "cuda"
    
    # Gemini API 설정
    GEMINI_API_KEY: str = ""
    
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
