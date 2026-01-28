# Re-Fit AI Server

AI 기반 패션 추천 서버

## 빠른 시작

```bash
# 1. 가상환경 생성 및 활성화
python -m venv .venv
source .venv/Scripts/activate  # Windows
# source .venv/bin/activate    # Mac/Linux

# 2. 의존성 설치
pip install -r requirements.txt

# 3. 환경 변수 설정 (ai/.env 파일 생성)
# 아래 템플릿 참고

# 4. 서버 실행
uvicorn app.main:app --reload --port 8000

# API 문서: http://localhost:8000/docs
```

### 환경 변수 설정

`ai/.env` 파일을 생성하고 아래 내용을 입력:

```env
# 환경 설정
DEBUG=true
DEVICE=cuda

# Gemini API (필수) - https://aistudio.google.com/apikey 에서 발급
GEMINI_API_KEY=your_gemini_api_key_here
```

## API

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `/health` | 서버 상태 |
| POST | `/api/v1/closet/analyze` | 옷장 아이템 분석 |
| POST | `/api/v1/market/similar` | 스냅 기반 대체 매물 추천 |
| PATCH | `/api/v1/market/{clothesId}/metadata` | 메타데이터 수정 |
| POST | `/api/v1/avatar/generate` | 아바타 생성 |
| POST | `/api/v1/fitting/simulate` | 피팅 시뮬레이션 |

## 폴더 구조

```
ai/
├── app/
│   ├── main.py           # FastAPI 앱
│   ├── config.py         # 환경 설정
│   ├── schemas.py        # 요청/응답 모델
│   ├── pipeline.py       # AI 파이프라인 (CLIP, 배경제거)
│   ├── database.py       # ChromaDB 관리
│   ├── avatar_service.py # 아바타 생성 (Gemini)
│   ├── fitting_service.py # 가상 피팅 (Gemini)
│   └── avatars/          # 표준 아바타 이미지
├── docs/
├── chroma_db/
└── requirements.txt
```

## 문서

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - API 상세 명세
- [PROGRESS.md](docs/PROGRESS.md) - 진행 현황

## 기술 스택

- FastAPI
- ChromaDB (벡터 DB)
- Fashion-CLIP (임베딩)
- **Gemini 3 Pro** (아바타 생성, 가상 피팅)
