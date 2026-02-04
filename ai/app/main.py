"""
FastAPI 메인 애플리케이션
- Depends()를 통한 의존성 주입
- logging 모듈 사용
"""
import logging
import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings, Settings
from app.schemas import (
    HealthResponse,
    ClosetAnalyzeRequest, ClosetAnalyzeResponse,
    MarketSimilarRequest, MarketSimilarResponse,
    MarketMetadataUpdateRequest, MarketMetadataUpdateResponse,
    AvatarGenerateRequest, AvatarGenerateResponse,
    FittingSimulateRequest, FittingSimulateResponse,
)
from app.pipeline import FashionPipeline
from app.database import VectorStore


# 로깅 설정
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# I/O 작업용 ThreadPoolExecutor (Gemini API 호출 등)
# 외부 API 호출은 I/O-bound이므로 스레드 수를 넉넉하게
io_executor = ThreadPoolExecutor(max_workers=10, thread_name_prefix="IO-Work-")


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
    
    # 3. 모델 및 데이터 프리로딩 (First Request Latency 제거)
    logger.info("⚡ AI 모델 및 데이터 프리로딩 시작...")
    try:
        app.state.pipeline._load_models()
        app.state.pipeline._load_data()
        logger.info("⚡ 프리로딩 완료")
    except Exception as e:
        logger.error(f"❌ 프리로딩 실패 (서버는 계속 실행됩니다): {e}")
    
    logger.info("✅ 초기화 완료")
    logger.info("=" * 50)
    
    yield
    
    # 종료 처리
    io_executor.shutdown(wait=True)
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
    pipeline: FashionPipeline = Depends(get_pipeline),
    vector_store: VectorStore = Depends(get_vector_store)
):
    """옷장 아이템 분석 + 유사 무신사 상품 검색 + ChromaDB 저장"""
    try:
        # [DEBUG] 요청 정보 로깅
        logger.info("=" * 60)
        logger.info(f"[DEBUG] /api/v1/closet/analyze 요청 수신")
        logger.info(f"[DEBUG] clothes_id: {request.clothes_id}")
        logger.info(f"[DEBUG] image_url: {request.image_url}")
        logger.info(f"[DEBUG] major_category: {request.major_category}")
        logger.info(f"[DEBUG] sub_category: {request.sub_category}")
        logger.info(f"[DEBUG] is_private: {request.is_private}")
        logger.info("=" * 60)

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
        
        # Step 3: ChromaDB market_items 컬렉션에 저장 (최대 3회 재시도)
        # 주의: goods_no 필드에 clothes_id 값을 넣음 (검색 API와 일관성 유지)
        metadata = {
            "goods_no": request.clothes_id,
            "category": request.major_category or "",
            "subCategory": request.sub_category or "",
            "is_private": request.is_private
        }
        
        upsert_success = False
        for attempt in range(3):
            upsert_success = vector_store.upsert_market_item(
                clothes_id=request.clothes_id,
                embedding=embedding,
                metadata=metadata
            )
            if upsert_success:
                logger.info(f"ChromaDB 저장 성공 - clothesId: {request.clothes_id}, 시도: {attempt + 1}")
                break
            logger.warning(f"ChromaDB 저장 재시도 {attempt + 1}/3 - clothesId: {request.clothes_id}")
            import time
            time.sleep(0.5)  # 0.5초 대기 후 재시도
        
        if not upsert_success:
            logger.error(f"ChromaDB 저장 최종 실패 - clothesId: {request.clothes_id}")
        
        # 응답에 clothesId 및 chromadb_saved 포함
        search_result["clothesId"] = request.clothes_id
        search_result["chromadbSaved"] = upsert_success

        # [DEBUG] 응답 정보 로깅
        logger.info("=" * 60)
        logger.info(f"[DEBUG] /api/v1/closet/analyze 응답 생성")
        logger.info(f"[DEBUG] clothes_id: {request.clothes_id}")
        logger.info(f"[DEBUG] chromadb_saved: {upsert_success}")
        matched_items = search_result.get("matchedMusinsaItems", [])
        logger.info(f"[DEBUG] matchedMusinsaItems 개수: {len(matched_items)}")
        for idx, item in enumerate(matched_items):
            logger.info(f"[DEBUG]   [{idx+1}] musinsaProductId={item.get('musinsaProductId')}, "
                       f"similarityScore={item.get('similarityScore')}, rank={item.get('rank')}")
        logger.info("=" * 60)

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
    pipeline: FashionPipeline = Depends(get_pipeline)
):
    """Step 3: 스냅 기반 대체 매물 추천 (goods_no로 임베딩 조회)"""
    try:
        return pipeline.recommend_market_items_by_snaps(
            snaps=request.snaps,
            limit=request.limit
        )
    except Exception as e:
        logger.error(f"Market similar error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.patch("/api/v1/market/{clothes_id}/metadata", response_model=MarketMetadataUpdateResponse, tags=["Market"])
def update_market_metadata(
    clothes_id: int,
    request: MarketMetadataUpdateRequest,
    vector_store: VectorStore = Depends(get_vector_store)
):
    """market_items 메타데이터 수정 (부분 업데이트)"""
    # 업데이트할 필드만 추출 (None이 아닌 값만)
    update_data = {}
    updated_fields = []
    
    if request.price is not None:
        update_data["price"] = request.price
        updated_fields.append("price")
    if request.is_private is not None:
        update_data["is_private"] = request.is_private
        updated_fields.append("is_private")
    if request.size is not None:
        update_data["size"] = request.size
        updated_fields.append("size")
    if request.name is not None:
        update_data["name"] = request.name
        updated_fields.append("name")
    if request.category is not None:
        update_data["category"] = request.category
        updated_fields.append("category")
    if request.sub_category is not None:
        update_data["subCategory"] = request.sub_category
        update_data["sub_category"] = request.sub_category
        updated_fields.append("sub_category")
    
    if not update_data:
        raise HTTPException(status_code=400, detail="수정할 필드가 없습니다")
    
    success = vector_store.update_market_metadata(clothes_id, update_data)
    
    if not success:
        raise HTTPException(status_code=404, detail=f"아이템을 찾을 수 없습니다: {clothes_id}")
    
    return MarketMetadataUpdateResponse(
        success=True,
        clothes_id=clothes_id,
        updated_fields=updated_fields
    )


# ============================================================
# Avatar (P2)
# ============================================================

@app.post("/api/v1/avatar/generate", response_model=AvatarGenerateResponse, tags=["Avatar"])
async def generate_avatar(request: AvatarGenerateRequest):
    """사용자 사진 기반 아바타 생성 (async)
    
    1. 성별 + 체형에 맞는 표준 아바타 선택
    2. Gemini API로 사용자 얼굴 합성 (I/O 작업)
    3. 생성된 아바타 이미지 URL 반환
    """
    from app.avatar_service import get_avatar_service
    
    try:
        avatar_service = get_avatar_service()
        
        # Gemini API 호출은 I/O-bound → ThreadPool에서 실행
        loop = asyncio.get_event_loop()
        result_path = await loop.run_in_executor(
            io_executor,
            lambda: avatar_service.swap_face(
                user_image_base64=request.img_base64,
                gender=request.gender,
                body_type_id=request.body_type,
                user_id=request.user_id,
                realism_level=request.realism_level.value
            )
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
async def simulate_fitting(request: FittingSimulateRequest):
    """가상 피팅 시뮬레이션 (async)
    
    1. 아바타 이미지와 여러 의류 이미지를 로드
    2. Gemini API로 가상 피팅 수행 (I/O 작업)
    3. 결과 이미지 URL 반환
    """
    from app.fitting_service import get_fitting_service
    
    try:
        fitting_service = get_fitting_service()
        
        # clothing_items를 dict 리스트로 변환
        clothing_items = [
            {"category": item.category, "image_url": item.image_url}
            for item in request.clothing_items
        ]
        
        # Gemini API 호출은 I/O-bound → ThreadPool에서 실행
        loop = asyncio.get_event_loop()
        result_path = await loop.run_in_executor(
            io_executor,
            lambda: fitting_service.simulate_fitting(
                avatar_img_url=request.avatar_img_url,
                clothing_items=clothing_items
            )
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
