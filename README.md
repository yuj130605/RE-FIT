# RE:FIT - AI 기반 패션 커뮤니티 & 중고 거래 플랫폼

> 나만의 가상 옷장에서 AI 추천으로 스타일을 완성하고, 중고 패션 아이템을 거래하세요!

---

## 📌 프로젝트 개요

**RE:FIT**은 사용자가 자신의 옷을 등록하면 AI가 스타일을 분석하고, 무신사 스냅 기반으로 유사한 아이템을 추천해주는 패션 플랫폼입니다. 가상 피팅과 아바타 생성 기능으로 실제 구매 전 스타일을 미리 확인할 수 있으며, 중고 의류 경매/거래 기능도 제공합니다.

### 🎯 핵심 기능

| 기능 | 설명 |
|------|------|
| 🧥 **가상 옷장 관리** | 내 옷을 등록하고 AI가 자동으로 분석 |
| 🔍 **AI 기반 추천** | Fashion-CLIP 임베딩으로 유사 스타일 아이템 추천 |
| 👤 **아바타 생성** | AI로 내 사진 기반 아바타 생성 |
| 👕 **가상 피팅** | 아바타에 옷을 입혀보는 가상 피팅 시뮬레이션 |
| 💰 **중고 거래** | 옷 판매 등록 및 실시간 경매 기능 |
| 💬 **실시간 채팅** | WebSocket 기반 1:1 채팅 |

---

## 🏗️ 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Flutter)                       │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NGINX (Reverse Proxy)                        │
└─────────────────────────────────────────────────────────────────┘
                    │                           │
                    ▼                           ▼
    ┌─────────────────────────┐     ┌─────────────────────────┐
    │   Backend (Spring Boot)  │     │     AI Server (FastAPI)  │
    │   - REST API             │────▶│   - 이미지 분석           │
    │   - JWT 인증             │     │   - 임베딩 생성           │
    │   - 경매/채팅 처리        │     │   - 추천 알고리즘          │
    └─────────────────────────┘     └─────────────────────────┘
              │                               │
              ▼                               ▼
    ┌─────────────────┐           ┌─────────────────────────┐
    │   MySQL + Redis  │           │   ChromaDB + Gemini     │
    └─────────────────┘           └─────────────────────────┘
```

---

## 📁 프로젝트 구조

```
B206_1th/
├── 📂 backend/              # Spring Boot 백엔드
│   └── src/main/java/com/ssafy/refit/
│       ├── domain/          # 비즈니스 도메인
│       │   ├── user/        # 사용자 관리 (OAuth, 프로필)
│       │   ├── clothes/     # 옷장 & 의류 관리
│       │   ├── auction/     # 경매 시스템
│       │   ├── chat/        # 실시간 채팅 (WebSocket)
│       │   ├── trade/       # 거래 처리
│       │   ├── fitting/     # 가상 피팅
│       │   └── product/     # 무신사 상품 데이터
│       ├── config/          # 보안, Swagger, WebSocket 설정
│       └── common/          # 공통 유틸 및 예외 처리
│
├── 📂 ai/                   # FastAPI AI 서버
│   └── app/
│       ├── main.py          # API 엔드포인트
│       ├── pipeline.py      # Fashion-CLIP 파이프라인
│       ├── database.py      # ChromaDB 벡터 스토어
│       ├── avatar_service.py  # Gemini 아바타 생성
│       ├── fitting_service.py # Gemini 가상 피팅
│       └── schemas.py       # Pydantic 스키마
│
├── 📂 front/                # Flutter 프론트엔드
├── 📂 infra/                # Docker & 인프라 설정
└── 📂 nginx/                # NGINX 설정
```

---

## 🔧 기술 스택

### Backend
| 분류 | 기술 |
|------|------|
| Framework | Spring Boot 3.x |
| Security | Spring Security, JWT, OAuth 2.0 |
| Database | MySQL, Flyway (마이그레이션) |
| Cache | Redis |
| Realtime | WebSocket (STOMP) |
| Storage | AWS S3 |
| API Docs | Swagger/OpenAPI |

### AI Server
| 분류 | 기술 |
|------|------|
| Framework | FastAPI |
| Embedding | Fashion-CLIP, BRIA-RMBG (배경 제거) |
| Vector DB | ChromaDB |
| Generative AI | Gemini 3 Pro (아바타, 가상 피팅) |
| Image Processing | PIL, OpenCV |

### Infrastructure
| 분류 | 기술 |
|------|------|
| Container | Docker, Docker Compose |
| CI/CD | GitLab CI, Jenkins |
| Reverse Proxy | NGINX |

---

## 📡 API 엔드포인트

### Backend API (Swagger: `/swagger-ui/index.html`)

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `/api/auth/signup` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET | `/api/users/me` | 내 정보 조회 |
| POST | `/api/clothes` | 옷 등록 |
| GET | `/api/clothes` | 옷 목록 조회 |
| POST | `/api/auction/bid` | 경매 입찰 |
| GET | `/api/chat/rooms` | 채팅방 목록 |

### AI API (Swagger: `/docs`)

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `/health` | 서버 상태 확인 |
| POST | `/api/v1/closet/analyze` | 옷 이미지 분석 + 유사 상품 검색 |
| POST | `/api/v1/market/similar` | 스냅 기반 대체 매물 추천 |
| POST | `/api/v1/avatar/generate` | 사용자 아바타 생성 |
| POST | `/api/v1/fitting/simulate` | 가상 피팅 시뮬레이션 |

---

## 🗄️ 데이터 모델

### 주요 엔티티

```mermaid
erDiagram
    User ||--o{ Clothes : owns
    User ||--o{ Bid : places
    User ||--o{ ChatRoom : participates
    Clothes ||--o{ SalesInfo : has
    Clothes ||--o{ ClothesStyle : has
    Clothes }o--|| Category : belongs
    SalesInfo ||--o{ Bid : receives
```

| 엔티티 | 설명 |
|--------|------|
| `User` | 사용자 정보 (OAuth, 체형, 아바타) |
| `Clothes` | 옷 정보 (이미지, 임베딩, AI 분석 상태) |
| `SalesInfo` | 판매 정보 (가격, 경매 종료 시간) |
| `Bid` | 경매 입찰 기록 |
| `ChatRoom` / `ChatMessage` | 실시간 채팅 |

---

## 🤖 AI 추천 알고리즘

```mermaid
flowchart LR
    A[옷 이미지 업로드] --> B[배경 제거<br/>BRIA-RMBG]
    B --> C[임베딩 생성<br/>Fashion-CLIP]
    C --> D[유사 상품 검색<br/>ChromaDB]
    D --> E[무신사 스냅 매칭]
    E --> F[대체 매물 추천]
```

1. **이미지 전처리**: BRIA-RMBG로 의류 배경 제거
2. **임베딩 생성**: Fashion-CLIP으로 512차원 벡터 생성
3. **유사 상품 검색**: ChromaDB에서 코사인 유사도 기반 검색
4. **스냅 기반 추천**: 무신사 스냅(코디 데이터)에서 유사한 스타일 찾기

---

## 👥 팀 B206

| 역할 | 담당자 |
|------|--------|
| Backend / Frontend | 박정훈, 석주연, 이유진  |
| AI | 김용수, 정선열 |
| Infra | 안도형 |

---

## 📄 라이선스

이 프로젝트는 SSAFY 14기 공통 프로젝트의 일환으로 개발되었습니다.
