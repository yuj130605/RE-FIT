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
    major_category: Optional[str] = None
    sub_category: Optional[str] = None
    is_private: int = 0  # 0: 공개, 1: 비공개


class MatchedMusinsaItem(CamelModel):
    musinsa_product_id: int
    similarity_score: float
    rank: int


class ClosetAnalyzeResponse(CamelModel):
    clothes_id: int
    embedded_vector: List[float]
    matched_musinsa_items: List[MatchedMusinsaItem] = []
    chromadb_saved: bool = True  # ChromaDB 저장 성공 여부


# ============================================================
# Market Similar (Step 3: 스냅 기반 대체 매물 추천)
# ============================================================

class MusinsaItem(CamelModel):
    musinsa_product_id: int
    major_category: str
    sub_category: Optional[str] = None


class Snap(CamelModel):
    snap_id: int
    musinsa_items: List[MusinsaItem]


class MarketSimilarRequest(CamelModel):
    snaps: List[Snap]
    limit: int = 3


class ReplaceItem(CamelModel):
    clothes_id: int
    similarity_score: float


class RecommendedItem(CamelModel):
    musinsa_product_id: int
    replace_items: List[ReplaceItem]


class SnapRecommendation(CamelModel):
    snap_id: int
    recommended_items: List[RecommendedItem]


class MarketSimilarResponse(CamelModel):
    recommendations: List[SnapRecommendation]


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


class RealismLevel(int, Enum):
    PIXEL_ART = 1     # 픽셀아트
    STYLIZED = 2      # 3D 스타일화
    REALISTIC = 3     # 실사 (기본값)


class AvatarGenerateRequest(CamelModel):
    user_id: int
    img_base64: str                                    # Base64 인코딩된 이미지
    gender: Gender
    height: float                                      # DB float 타입과 통일
    weight: float                                      # DB float 타입과 통일
    body_type: BodyType = Field(alias="bodyTypeId")   # Backend 호환
    realism_level: RealismLevel = RealismLevel.REALISTIC  # 실사도 레벨 (1=픽셀, 2=스타일, 3=실사)


class AvatarGenerateResponse(CamelModel):
    avatar_img_url: str
    user_id: int


# ============================================================
# Fitting Simulate
# ============================================================

class ClothingItem(CamelModel):
    """개별 의류 아이템"""
    category: str  # 자유 문자열 (TOP, BOTTOM, 상의, 하의 등)
    image_url: str


class FittingSimulateRequest(CamelModel):
    avatar_img_url: str                    # 아바타 이미지 URL
    clothing_items: List[ClothingItem]     # 의류 아이템 목록 (최대 10개)


class FittingSimulateResponse(CamelModel):
    result_image_url: str


# ============================================================
# Market Metadata Update
# ============================================================

class MarketMetadataUpdateRequest(CamelModel):
    """market_items 메타데이터 수정 요청"""
    price: Optional[int] = None
    is_private: Optional[int] = None  # 0: 공개, 1: 비공개
    size: Optional[str] = None
    name: Optional[str] = None
    category: Optional[str] = None
    sub_category: Optional[str] = None


class MarketMetadataUpdateResponse(CamelModel):
    """메타데이터 수정 응답"""
    success: bool
    clothes_id: int
    updated_fields: List[str] = []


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
