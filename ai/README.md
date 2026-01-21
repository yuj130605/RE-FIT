# Re-Fit AI Server

AI 기반 패션 추천 서버

## 빠른 시작

```bash
# 의존성 설치
pip install -r requirements.txt

# 서버 실행
uvicorn app.main:app --reload --port 8000

# API 문서: http://localhost:8000/docs
```

## API

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `/health` | 서버 상태 |
| POST | `/api/v1/closet/analyze` | 옷장 아이템 분석 |
| POST | `/api/v1/market/similar` | 유사 판매 상품 검색 |
| POST | `/api/v1/avatar/generate` | 아바타 생성 |
| POST | `/api/v1/fitting/simulate` | 피팅 시뮬레이션 |

## 폴더 구조

```
ai/
├── app/
│   ├── main.py        # FastAPI 앱
│   ├── config.py      # 환경 설정
│   ├── schemas.py     # 요청/응답 모델
│   ├── pipeline.py    # AI 파이프라인
│   └── database.py    # ChromaDB 관리
├── docs/              # 문서
│   ├── ARCHITECTURE.md
│   └── PROGRESS.md
├── chroma_db/         # 벡터 DB
└── requirements.txt
```

## 문서

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - API 상세 명세
- [PROGRESS.md](docs/PROGRESS.md) - 진행 현황

## 기술 스택

- FastAPI
- ChromaDB
- Segformer (의류 세그멘테이션)
- Fashion-CLIP (임베딩)
