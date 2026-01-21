"""
FastAPI 메인 애플리케이션
- Depends()를 통한 의존성 주입
- logging 모듈 사용
"""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings, Settings
from app.schemas import (
    HealthResponse,
    ClosetAnalyzeRequest, ClosetAnalyzeResponse,
    MarketSimilarRequest, MarketSimilarResponse,
    AvatarGenerateRequest, AvatarGenerateResponse,
    FittingSimulateRequest, FittingSimulateResponse,
)
from app.pipeline import ImagePipeline
from app.database import VectorStore


# 로깅 설정
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """서버 시작/종료 이벤트"""
    logger.info("=" * 50)
    logger.info("🚀 Re-Fit AI Server 시작")
    logger.info("=" * 50)
    
    # 1. 파이프라인 초기화
    app.state.pipeline = ImagePipeline()
    
    # 2. DB 연결
    app.state.vector_store = VectorStore()
    app.state.vector_store.connect()
    
    logger.info("✅ 초기화 완료")
    logger.info("=" * 50)
    
    yield
    
    # 종료 처리
    logger.info("👋 서버 종료")


# FastAPI 앱 생성
settings = get_settings()
app = FastAPI(
    title=settings.APP_NAME,
    description="AI 기반 패션 추천 서버",
    version="1.0.0",
    lifespan=lifespan
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# 의존성 주입 함수
# ============================================================

def get_pipeline() -> ImagePipeline:
    """파이프라인 의존성"""
    return app.state.pipeline


def get_vector_store() -> VectorStore:
    """벡터 스토어 의존성"""
    return app.state.vector_store


# ============================================================
# Health Check
# ============================================================

@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check(
    pipeline: ImagePipeline = Depends(get_pipeline),
    vector_store: VectorStore = Depends(get_vector_store)
):
    """서버 상태 확인"""
    return HealthResponse(
        status="ok",
        models_loaded=pipeline.is_loaded() if pipeline else False,
        chroma_connected=vector_store.is_connected() if vector_store else False
    )


# ============================================================
# Closet Analyze (P0)
# ============================================================

@app.post("/api/v1/closet/analyze", response_model=ClosetAnalyzeResponse, tags=["Closet"])
def analyze_closet_item(
    request: ClosetAnalyzeRequest,
    pipeline: ImagePipeline = Depends(get_pipeline),
    vector_store: VectorStore = Depends(get_vector_store)
):
    """옷장 아이템 분석 + 유사 무신사 상품 검색"""
    # TODO: 실제 구현
    raise HTTPException(status_code=501, detail="Not Implemented")


# ============================================================
# Market Similar (P1)
# ============================================================

@app.post("/api/v1/market/similar", response_model=MarketSimilarResponse, tags=["Market"])
def search_similar_market_items(
    request: MarketSimilarRequest,
    vector_store: VectorStore = Depends(get_vector_store)
):
    """유사 판매 상품 조회"""
    # TODO: 실제 구현
    raise HTTPException(status_code=501, detail="Not Implemented")


# ============================================================
# Avatar (P2)
# ============================================================

@app.post("/api/v1/avatar/generate", response_model=AvatarGenerateResponse, tags=["Avatar"])
def generate_avatar(request: AvatarGenerateRequest):
    """아바타 생성"""
    # TODO: 실제 구현
    raise HTTPException(status_code=501, detail="Not Implemented")


# ============================================================
# Fitting (P2)
# ============================================================

@app.post("/api/v1/fitting/simulate", response_model=FittingSimulateResponse, tags=["Fitting"])
def simulate_fitting(request: FittingSimulateRequest):
    """피팅 시뮬레이션"""
    # TODO: 실제 구현
    raise HTTPException(status_code=501, detail="Not Implemented")


# ============================================================
# Admin
# ============================================================

@app.post("/api/v1/models/load", tags=["Admin"])
def load_models(pipeline: ImagePipeline = Depends(get_pipeline)):
    """AI 모델 수동 로딩"""
    if pipeline is None:
        raise HTTPException(status_code=500, detail="Pipeline not initialized")
    
    success = pipeline.load_models()
    if success:
        return {"message": "Models loaded successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to load models")
