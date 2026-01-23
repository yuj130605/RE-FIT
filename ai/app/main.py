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
from app.pipeline import FashionPipeline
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
    
    # 1. DB 연결 (먼저 초기화)
    app.state.vector_store = VectorStore()
    app.state.vector_store.connect()
    
    # 2. 파이프라인 초기화 (DB 주입)
    app.state.pipeline = FashionPipeline(db=app.state.vector_store)
    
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

def get_pipeline() -> FashionPipeline:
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
    pipeline: FashionPipeline = Depends(get_pipeline),
    vector_store: VectorStore = Depends(get_vector_store)
):
    """서버 상태 확인"""
    models_loaded = pipeline.rmbg_model is not None and pipeline.clip_model is not None
    return HealthResponse(
        status="ok",
        models_loaded=models_loaded,
        chroma_connected=vector_store.is_connected() if vector_store else False
    )


# ============================================================
# Closet Analyze (P0)
# ============================================================

@app.post("/api/v1/closet/analyze", response_model=ClosetAnalyzeResponse, tags=["Closet"])
def analyze_closet_item(
    request: ClosetAnalyzeRequest,
    pipeline: FashionPipeline = Depends(get_pipeline)
):
    """옷장 아이템 분석 + 유사 무신사 상품 검색"""
    try:

        # Step 1: 이미지 처리 (배경 제거 + 임베딩)
        process_result = pipeline.process_image(request.image_url)
        if process_result.get("error"):
            raise HTTPException(status_code=400, detail=process_result["error"])
        
        embedding = process_result["embedding"]
        
        # Step 2: 유사 아이템 + 스냅 검색 (카테고리 필터링 적용)
        search_result = pipeline.find_similar_items_and_snaps(
            embedding=embedding,
            major_category=request.major_category,
            sub_category=request.sub_category,
            top_k=5
        )
        # 응답에 clothesId 포함
        search_result["clothesId"] = request.clothes_id

        return search_result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Closet analyze error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Market Similar (P1)
# ============================================================

@app.post("/api/v1/market/similar", response_model=MarketSimilarResponse, tags=["Market"])
def search_similar_market_items(
    request: MarketSimilarRequest,
    vector_store: VectorStore = Depends(get_vector_store)
):
    """유사 판매 상품 조회 (벡터 기반)"""
    try:
        results = vector_store.search_market(
            embedding=request.anchor_vector,
            k=request.limit
        )
        
        market_items = []
        for item in results:
            market_items.append({
                "id": item.get("id"),
                "goods_no": item.get("goods_no"),
                "brand": item.get("brand"),
                "name": item.get("name"),
                "price": item.get("price"),
                "similarity": item.get("similarity", 0.0),
                "image_url": item.get("image_url")
            })
        
        return {"market_items": market_items}
    except Exception as e:
        logger.error(f"Market search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Avatar (P2)
# ============================================================

@app.post("/api/v1/avatar/generate", response_model=AvatarGenerateResponse, tags=["Avatar"])
def generate_avatar(request: AvatarGenerateRequest):
    """사용자 사진 기반 아바타 생성
    
    1. 성별 + 체형에 맞는 표준 아바타 선택
    2. Gemini API로 사용자 얼굴 합성
    3. 생성된 아바타 이미지 URL 반환
    """
    from app.avatar_service import get_avatar_service
    
    try:
        avatar_service = get_avatar_service()
        
        # body_type은 int Enum이므로 .value로 정수값 추출
        result_path = avatar_service.swap_face(
            user_image_url=request.img_url,
            gender=request.gender.value,
            body_type_id=request.body_type.value,
            user_id=request.user_id
        )
        
        return AvatarGenerateResponse(
            avatar_img_url=result_path,
            user_id=request.user_id
        )
        
    except FileNotFoundError as e:
        logger.error(f"Avatar file not found: {e}")
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        logger.error(f"Avatar generation failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Avatar generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Fitting (P2)
# ============================================================

@app.post("/api/v1/fitting/simulate", response_model=FittingSimulateResponse, tags=["Fitting"])
def simulate_fitting(request: FittingSimulateRequest):
    """가상 피팅 시뮬레이션
    
    1. 아바타 이미지와 여러 의류 이미지를 로드
    2. Gemini API로 가상 피팅 수행
    3. 결과 이미지 URL 반환
    """
    from app.fitting_service import get_fitting_service
    
    try:
        fitting_service = get_fitting_service()
        
        # clothing_items를 dict 리스트로 변환
        clothing_items = [
            {"category": item.category.value, "image_url": item.image_url}
            for item in request.clothing_items
        ]
        
        result_path = fitting_service.simulate_fitting(
            avatar_img_url=request.avatar_img_url,
            clothing_items=clothing_items
        )
        
        return FittingSimulateResponse(result_image_url=result_path)
        
    except FileNotFoundError as e:
        logger.error(f"Fitting image not found: {e}")
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        logger.error(f"Fitting failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Fitting error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Admin
# ============================================================

@app.post("/api/v1/models/load", tags=["Admin"])
def load_models(pipeline: FashionPipeline = Depends(get_pipeline)):
    """AI 모델 수동 로딩"""
    if pipeline is None:
        raise HTTPException(status_code=500, detail="Pipeline not initialized")
    
    try:
        pipeline._load_models()
        return {"message": "Models loaded successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
