"""
Pydantic 요청/응답 스키마
- alias_generator로 자동 camelCase 변환
"""
from typing import List, Optional
from enum import Enum
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


# ============================================================
# 공통 설정 (모든 모델에서 상속)
# ============================================================

class CamelModel(BaseModel):
    """camelCase 자동 변환 베이스 모델"""
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True
    )


# ============================================================
# Health Check
# ============================================================

class HealthResponse(CamelModel):
    status: str = "ok"
    models_loaded: bool = False
    chroma_connected: bool = False


# ============================================================
# Closet Analyze
# ============================================================

class ClosetAnalyzeRequest(CamelModel):
    clothes_id: int
    image_url: str


class MatchedMusinsaItem(CamelModel):
    musinsa_product_id: int
    similarity_score: float
    rank: int


class ClosetAnalyzeResponse(CamelModel):
    clothes_id: int
    embedded_vector: List[float]
    matched_musinsa_items: List[MatchedMusinsaItem] = []


# ============================================================
# Market Similar
# ============================================================

class MarketSimilarRequest(CamelModel):
    anchor_vector: List[float]
    category_id: Optional[int] = None
    gender: Optional[str] = None
    limit: int = 10


class MarketItem(CamelModel):
    clothes_id: int
    similarity_score: float
    rank: int


class MarketSimilarResponse(CamelModel):
    market_items: List[MarketItem] = []


# ============================================================
# Avatar Generate
# ============================================================

class Gender(str, Enum):
    M = "M"      # 남성
    F = "F"      # 여성


class BodyType(int, Enum):
    SLIM = 1       # 마른 체형
    NORMAL = 2     # 보통 체형
    MUSCULAR = 3   # 근육 체형
    CHUBBY = 4     # 통통한 체형
    OBESE = 5      # 비만 체형


class AvatarGenerateRequest(CamelModel):
    user_id: int
    img_base64: str                                    # Base64 인코딩된 이미지
    gender: Gender
    height: float                                      # DB float 타입과 통일
    weight: float                                      # DB float 타입과 통일
    body_type: BodyType = Field(alias="bodyTypeId")   # Backend 호환


class AvatarGenerateResponse(CamelModel):
    avatar_img_url: str
    user_id: int


# ============================================================
# Fitting Simulate
# ============================================================

class ClothingCategory(str, Enum):
    TOP = "TOP"           # 상의
    BOTTOM = "BOTTOM"     # 하의
    OUTER = "OUTER"       # 아우터
    DRESS = "DRESS"       # 원피스
    SHOES = "SHOES"       # 신발
    ACCESSORY = "ACCESSORY"  # 액세서리


class ClothingItem(CamelModel):
    """개별 의류 아이템"""
    category: ClothingCategory
    image_url: str


class FittingSimulateRequest(CamelModel):
    avatar_img_url: str                    # 아바타 이미지 URL
    clothing_items: List[ClothingItem]     # 의류 아이템 목록 (최대 10개)


class FittingSimulateResponse(CamelModel):
    result_image_url: str


# ============================================================
# Internal (내부 사용)
# ============================================================

class DetectedItem(BaseModel):
    class_id: int
    name: str
    ratio: float


class SimilarProduct(BaseModel):
    goods_no: str
    name: str
    brand: str
    category: str
    similarity: float
