"""
Pydantic 요청/응답 스키마
- alias_generator로 자동 camelCase 변환
"""
from typing import List, Optional
from enum import Enum
from pydantic import BaseModel, ConfigDict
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
    MALE = "MALE"
    FEMALE = "FEMALE"


class BodyType(str, Enum):
    SLIM = "SLIM"
    NORMAL = "NORMAL"
    MUSCULAR = "MUSCULAR"
    CHUBBY = "CHUBBY"


class AvatarGenerateRequest(CamelModel):
    user_id: int
    img_url: str
    gender: Gender
    height: int
    weight: int
    body_type: BodyType


class AvatarGenerateResponse(CamelModel):
    avatar_img_url: str
    user_id: int


# ============================================================
# Fitting Simulate
# ============================================================

class FittingSimulateRequest(CamelModel):
    avatar_id: str
    clothes_image_url: str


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
