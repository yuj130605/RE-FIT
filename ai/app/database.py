"""
ChromaDB 벡터 스토어 관리
"""
import logging
from typing import List, Dict, Optional
import chromadb
from chromadb.errors import ChromaError
from app.config import get_settings

logger = logging.getLogger(__name__)


class VectorStore:
    """ChromaDB 클라이언트 관리."""
    
    def __init__(self):
        self.settings = get_settings()
        self.client: Optional[chromadb.PersistentClient] = None
        self.reference_items = None  # 무신사 카탈로그
        self.market_items = None     # 유저 판매 상품
    
    def connect(self) -> bool:
        """DB 연결"""
        try:
            self.client = chromadb.PersistentClient(path=self.settings.CHROMA_DB_PATH)
            
            # 컬렉션 초기화
            self.reference_items = self.client.get_or_create_collection(
                name="reference_items",
                metadata={"description": "무신사 상품 임베딩"}
            )
            self.market_items = self.client.get_or_create_collection(
                name="market_items",
                metadata={"description": "유저 판매 상품 임베딩"}
            )
            
            logger.info(f"ChromaDB 연결 완료: {self.settings.CHROMA_DB_PATH}")
            logger.info(f"  - reference_items: {self.reference_items.count()}개")
            logger.info(f"  - market_items: {self.market_items.count()}개")
            return True
        except ChromaError as e:
            logger.error(f"ChromaDB 연결 실패: {e}")
            return False
        except Exception as e:
            logger.error(f"예상치 못한 오류: {e}")
            return False
    
    def is_connected(self) -> bool:
        """연결 상태 확인"""
        return self.client is not None
    
    def _build_category_filter(
        self,
        major_category: Optional[str] = None,
        sub_category: Optional[str] = None
    ) -> Optional[Dict]:
        """카테고리 필터 조건 구성 (ChromaDB where 절)"""
        conditions = []
        
        if major_category:
            conditions.append({"category": major_category})
        
        if sub_category:
            conditions.append({"subCategory": {"$eq": sub_category}})
        
        if not conditions:
            return None
        elif len(conditions) == 1:
            return conditions[0]
        else:
            return {"$and": conditions}
    
    def _search_collection(
        self,
        collection,
        embedding: List[float],
        k: int = 5,
        major_category: Optional[str] = None,
        sub_category: Optional[str] = None,
        extra_filter: Optional[Dict] = None
    ) -> List[Dict]:
        """공통 컬렉션 검색 로직 (카테고리 필터링 지원)"""
        if not collection:
            return []
        
        # 1. 카테고리 필터 생성
        where_filter = self._build_category_filter(major_category, sub_category)
        
        # 2. 추가 필터 병합 (AND 조건)
        if extra_filter:
            if where_filter:
                where_filter = {"$and": [where_filter, extra_filter]}
            else:
                where_filter = extra_filter
        
        try:
            results = collection.query(
                query_embeddings=[embedding],
                n_results=k,
                where=where_filter,
                include=["metadatas", "distances"]
            )
            
            return [
                {"id": id_, "similarity": 1 - dist, **meta}
                for id_, meta, dist in zip(
                    results['ids'][0],
                    results['metadatas'][0],
                    results['distances'][0]
                )
            ]
        except ChromaError as e:
            logger.error(f"검색 실패: {e}")
            return []

    def search_reference(
        self, 
        embedding: List[float], 
        k: int = 5,
        major_category: Optional[str] = None,
        sub_category: Optional[str] = None
    ) -> List[Dict]:
        """reference_items에서 유사 상품 검색"""
        return self._search_collection(
            self.reference_items, embedding, k, major_category, sub_category
        )
    
    def search_market(
        self,
        embedding: List[float],
        k: int = 5,
        major_category: Optional[str] = None,
        sub_category: Optional[str] = None,
        exclude_goods_no: Optional[int] = None
    ) -> List[Dict]:
        """market_items에서 유사 상품 검색 (비공개 상품 제외, 자기 자신 제외)"""
        # 필터 조건: is_private=0 (공개 상품만)
        filters = [{"is_private": 0}]
        
        # 자기 자신 제외 필터 추가
        if exclude_goods_no is not None:
            filters.append({"goods_no": {"$ne": exclude_goods_no}})
        
        # 필터 조합
        if len(filters) == 1:
            extra_filter = filters[0]
        else:
            extra_filter = {"$and": filters}
        
        return self._search_collection(
            self.market_items, 
            embedding, 
            k, 
            major_category, 
            sub_category,
            extra_filter=extra_filter
        )
    
    def get_reference_embedding(self, goods_no: str) -> Optional[List[float]]:
        """reference_items에서 특정 상품 벡터 조회"""
        if not self.reference_items:
            return None
        
        try:
            result = self.reference_items.get(
                ids=[f"m_{goods_no}"],
                include=["embeddings"]
            )
            if result['embeddings'] is not None and len(result['embeddings']) > 0:
                return result['embeddings'][0]
        except ChromaError as e:
            logger.warning(f"벡터 조회 실패 ({goods_no}): {e}")
        return None
    
    def upsert_market_item(
        self,
        clothes_id: int,
        embedding: List[float],
        metadata: Dict
    ) -> bool:
        """market_items에 아이템 추가/업데이트"""
        if not self.market_items:
            return False
        
        try:
            self.market_items.upsert(
                ids=[f"u_{clothes_id}"],
                embeddings=[embedding],
                metadatas=[metadata]
            )
            return True
        except ChromaError as e:
            logger.error(f"Upsert 실패: {e}")
            return False
    
    def update_market_metadata(
        self,
        clothes_id: int,
        metadata: Dict
    ) -> bool:
        """market_items 메타데이터만 수정 (임베딩 유지)"""
        if not self.market_items:
            return False
        
        item_id = f"u_{clothes_id}"
        
        try:
            # 기존 아이템 존재 여부 확인
            existing = self.market_items.get(ids=[item_id])
            if not existing['ids']:
                logger.warning(f"아이템 없음: {item_id}")
                return False
            
            # 기존 메타데이터와 병합 (전달된 필드만 업데이트)
            current_metadata = existing['metadatas'][0] if existing['metadatas'] else {}
            updated_metadata = {**current_metadata, **metadata}
            
            # 메타데이터 업데이트
            self.market_items.update(
                ids=[item_id],
                metadatas=[updated_metadata]
            )
            logger.info(f"메타데이터 수정 완료: {item_id}")
            return True
        except ChromaError as e:
            logger.error(f"메타데이터 수정 실패 ({item_id}): {e}")
            return False
    
    def get_market_item(self, clothes_id: int) -> Optional[Dict]:
        """market_items에서 특정 아이템 조회"""
        if not self.market_items:
            return None
        
        try:
            result = self.market_items.get(
                ids=[f"u_{clothes_id}"],
                include=["metadatas"]
            )
            if result['ids']:
                return {
                    "id": result['ids'][0],
                    **result['metadatas'][0]
                }
        except ChromaError as e:
            logger.warning(f"아이템 조회 실패 ({clothes_id}): {e}")
        return None
