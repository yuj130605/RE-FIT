# 👔 RE:FIT

![대표 이미지](./readmefile/refit_main.png)

> ### AI 기반 옷장 공유 플랫폼

RE:FIT은 AI 기반의 옷장 공유 및 중고 의류 거래 서비스입니다.

사용자는 자신의 체형에 맞는 옷을 가상으로 입어보고, 간편하게 옷장을 관리할 수 있습니다.

---

# 📑 목차

- [✨ 핵심 기능](#-핵심-기능-key-features)
- [🛠️ 기술 스택](#️-기술-스택-tech-stack)
- [📂 프로젝트 구조](#-프로젝트-구조-architecture)
- [🏗️ 시스템 아키텍처](#️-시스템-아키텍처)
- [📊 ERD](#-erd)
- [👥 팀원](#-팀원-contributions)

---

## ✨ 핵심 기능 (Key Features)

### 1. 👗 AI 가상 아바타 및 가상 피팅 (Virtual Fitting)

|                                                                         |                                                                         |                                                                         |
| :---------------------------------------------------------------------: | :---------------------------------------------------------------------: | :---------------------------------------------------------------------: |
|     <img src="./readmefile/avatar1.png" width="200" height="auto"/>     |     <img src="./readmefile/avatar2.png" width="200" height="auto"/>     | <img src="./readmefile/virtualfitting1.png" width="200" height="auto"/> |
| <img src="./readmefile/virtualfitting2.png" width="200" height="auto"/> | <img src="./readmefile/virtualfitting3.png" width="200" height="auto"/> |                                                                         |

- **가상 아바타 생성:** 사용자의 사진을 업로드하면 AI 사용자가 선택한 단계에 따라서 가상의 아바타를 생성합니다.
- **가상 피팅:** 사용자의 가상 아바타에 선택한 의류를 AI가 자연스럽게 착용한 모습을 생성합니다.
- **비동기 처리:** WebClient 기반의 비동기 AI 서버 통신으로 보다 나은 사용자 경험을 제공합니다.

### 2. 🧥 AI 코디 추천 (AI Outfit Recommendation)

|                                                                     |                                                                      |
| :-----------------------------------------------------------------: | :------------------------------------------------------------------: |
| <img src="./readmefile/AIRecommend.png" width="300" height="auto"/> | <img src="./readmefile/AIRecommend2.png" width="300" height="auto"/> |

- **선택 의류 기반 추천:** 사용자가 선택한 의류의 시맨틱 정보 기반 유사도 검색을 통해 다른 유저 또는 본인의 옷들 중 스타일 조합을 추천합니다.
- **가능한 조합 의류 추천:** AI가 올라온 의류 중 무신사 스냅 데이터를 기반으로 유사도에 기반 구현가능한 의류 조합들을 추천합니다.

### 3. 🔨 실시간 경매 시스템 (Live Auction)

|                                                                  |                                                                  |                                                                  |
| :--------------------------------------------------------------: | :--------------------------------------------------------------: | :--------------------------------------------------------------: |
| <img src="./readmefile/auction1.png" width="200" height="auto"/> | <img src="./readmefile/auction2.png" width="200" height="auto"/> | <img src="./readmefile/auction3.png" width="200" height="auto"/> |
| <img src="./readmefile/auction4.png" width="200" height="auto"/> | <img src="./readmefile/auction5.png" width="200" height="auto"/> | <img src="./readmefile/auction6.png" width="200" height="auto"/> |
| <img src="./readmefile/auction7.png" width="200" height="auto"/> | <img src="./readmefile/auction8.png" width="200" height="auto"/> | <img src="./readmefile/auction9.png" width="200" height="auto"/> |

- **실시간 입찰:** 인기 있는 중고 의류에 대해 실시간으로 입찰 경쟁을 벌입니다.
- **동시성 제어:** **Redisson**을 활용한 분산 락(Distributed Rock) 구현으로 입찰 충돌을 완벽하게 제어합니다.
- **실시간 알림:** 상위 입찰 발생 시 WebSocket(STOMP)을 통해 실시간으로 알림을 전송합니다.
- **일괄 처리:** Batch Query를 활용한 경매 종료 처리로 적은 DB 조회로 성능을 최적화했습니다.

---

## 🛠️ 기술 스택 (Tech Stack)

### Frontend

<img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=React&logoColor=black"> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=TypeScript&logoColor=white"> <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=Tailwind-CSS&logoColor=white"> <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=Vite&logoColor=white"> <img src="https://img.shields.io/badge/Redux-764ABC?style=for-the-badge&logo=Redux&logoColor=white"> <img src="https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=Axios&logoColor=white"> <img src="https://img.shields.io/badge/React_DnD-222222?style=for-the-badge&logo=React&logoColor=white">

### Backend

<img src="https://img.shields.io/badge/Java-007396?style=for-the-badge&logo=java&logoColor=white"> <img src="https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=SpringBoot&logoColor=white"> <img src="https://img.shields.io/badge/Spring_Security-6DB33F?style=for-the-badge&logo=Spring-Security&logoColor=white"> <img src="https://img.shields.io/badge/OAuth2-3DDC84?style=for-the-badge&logo=Oauth&logoColor=white"> <img src="https://img.shields.io/badge/JPA-59666C?style=for-the-badge&logo=Hibernate&logoColor=white"> <img src="https://img.shields.io/badge/Spring_Data_JPA(Spec)-6DB33F?style=for-the-badge&logo=Spring&logoColor=white"> <img src="https://img.shields.io/badge/Spring_WebFlux-6DB33F?style=for-the-badge&logo=Spring&logoColor=white"> <img src="https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=MySQL&logoColor=white"> <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=Redis&logoColor=white">

### AI Service

<img src="https://img.shields.io/badge/Python-3C8CFF?style=for-the-badge&logo=python&logoColor=white"> <img src="https://img.shields.io/badge/FastAPI-000000?style=for-the-badge&logo=FastAPI&logoColor=white"> <img src="https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white"> <img src="https://img.shields.io/badge/Hugging%20Face-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black"> <img src="https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white"> <img src="https://img.shields.io/badge/ChromaDB-fc5203?style=for-the-badge&logoColor=white"> <img src="https://img.shields.io/badge/NumPy-013243?style=for-the-badge&logo=numpy&logoColor=white"> <img src="https://img.shields.io/badge/Pandas-150458?style=for-the-badge&logo=pandas&logoColor=white"> <img src="https://img.shields.io/badge/Pillow-333333?style=for-the-badge&logo=python&logoColor=white">

### Infra & Tools

<img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=Docker&logoColor=white"> <img src="https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=Amazon-AWS&logoColor=white"> <img src="https://img.shields.io/badge/Swagger-85EA2D?style=for-the-badge&logo=Swagger&logoColor=black"> <img src="https://img.shields.io/badge/GitLab%20runner-FC6D26?style=for-the-badge&logo=gitlab&logoColor=white"> <img src="https://img.shields.io/badge/Flyway-CC0200?style=for-the-badge&logo=Flyway&logoColor=white">

---

## 📂 프로젝트 구조 (Architecture)

```
S14P11B206/
├── ai/                     # AI Service (FastAPI)
│   ├── app/
│   │   ├── main.py         # AI 서버 진입점
│   │   ├── avatar_service.py # 아바타 생성 로직
│   │   ├── fitting_service.py # 가상 피팅 로직
│   │   └── pipeline.py     # AI 파이프라인
│   ├── Dockerfile
│   └── requirements.txt
├── backend/                # Spring Boot Backend
│   ├── src/main/java/com/ssafy/refit/
│   │   ├── domain/         # 도메인별 기능 (Auction, Clothes, Chat 등)
│   │   ├── common/         # 공통 유틸 및 설정 (GlobalException, Config 등)
│   │   └── notification/   # 알림 서비스
│   └── build.gradle
├── front/                  # React Frontend
│   ├── src/
│   │   ├── api/            # API 호출 모듈
│   │   ├── components/     # 재사용 컴포넌트 (Modal, Button 등)
│   │   ├── pages/          # 페이지 컴포넌트 (VirtualFitting, Home 등)
│   │   ├── store/          # Redux 상태 관리
│   │   └── types/          # TypeScript 타입 정의
│   └── package.json
└── README.md
```

---

## 🏗️ 시스템 아키텍처

![시스템 아키텍처](./readmefile/refit_시스템_아키텍처.png)

## 📊 ERD

![ERD](./readmefile/refit_ERD.png)

## 👥 팀원 (Contributions)

|   역할    |  이름  | 담당 업무                                           |
| :-------: | :----: | :-------------------------------------------------- |
| **BE/PM** | 박정훈 | DB 설계, 인증/인가(OAuth), 알림 기능, 프로젝트 관리 |
| **FE/BE** | 이유진 | 옷장 기능, 경매                                     |
| **FE/BE** | 석주연 | 채팅 기능, UI/UX, 디자인                            |
| **Infra** | 안도형 | 배포, CI/CD, 인프라 구축                            |
|  **AI**   | 김용수 | 가상 아바타, 가상 피팅, AI 추천 로직                |
|  **AI**   | 정선열 | 가상 아바타, 가상 피팅, AI 추천 로직                |

---
