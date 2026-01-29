# Refit 로컬 개발 가이드

Docker Compose를 사용한 **로컬 개발 환경** 실행 가이드입니다.

---

## 📋 사전 준비

- Docker Desktop 설치
- IntelliJ IDEA (선택)

---

## 🚀 1. IntelliJ로 개별 서비스 개발

### 1-1. MySQL과 Redis만 Docker로 실행

#### 방법 0: 전체실행
```bash
cd infra
docker compose -f docker compose.local.yml -p refit  --env-file ./env/.env.local up -d
```
#### 방법 1: MySQL + Redis만 실행 (권장)

```bash
cd infra
docker compose -f docker compose.local.yml up -d mysql redis
```

이렇게 하면:
- **MySQL**: `localhost:3307`로 접근 가능
- **Redis**: `localhost:6379`로 접근 가능

#### 방법 2: 각 컨테이너 개별 실행

**Frontend만 실행:**
```bash
cd infra
docker compose -f docker compose.local.yml up -d frontend
```
- `http://localhost:8083` 접근 가능

**Backend만 실행:**
```bash
cd infra
docker compose -f docker compose.local.yml up -d backend
```
> ⚠️ Backend는 MySQL과 Redis에 의존하므로, 이 명령어를 실행하면 MySQL과 Redis도 함께 시작됩니다.
- `http://localhost:8081` 접근 가능

**AI 서비스만 실행:**
```bash
cd infra
docker compose -f docker compose.local.yml up -d ai
```
- `http://localhost:8082` 접근 가능

**Nginx + 전체 스택 실행:**
```bash
cd infra
docker compose -f docker compose.local.yml up -d nginx
```
> ⚠️ Nginx는 Backend, AI, Frontend에 의존하므로, 이 명령어를 실행하면 모든 서비스가 시작됩니다.
- `http://localhost:81` 접근 가능

**컨테이너 상태 확인:**
```bash
docker compose -f docker compose.local.yml ps
```

**로그 확인:**
```bash
# 전체 로그
docker compose -f docker compose.local.yml logs -f

# 특정 서비스 로그
docker compose -f docker compose.local.yml logs -f frontend
docker compose -f docker compose.local.yml logs -f backend
```

**개별 컨테이너 중지:**
```bash
docker compose -f docker compose.local.yml stop frontend
docker compose -f docker compose.local.yml stop backend
```

### 1-2. IntelliJ에서 Backend 실행

1.  IntelliJ에서 `RefitApplication` 실행

2. `http://localhost:8081` 접근 가능

### 1-3. DB 초기화 (필요 시)

```bash
cd infra
docker compose -f docker-compose.local.yml -p refit down -v
```

```bash
docker compose -f docker-compose.local.yml -p refit up -d --build
```

---

## 🐳 2. Docker Compose로 전체 스택 실행

### 2-1. 전체 서비스 실행 (빌드 포함)

```bash
cd infra
docker compose -f docker compose.local.yml up --build
```

**실행되는 서비스:**
- Nginx (포트 80)
- Frontend (내부 8083)
- Backend (내부 8081)
- AI (내부 8082)
- MySQL (내부 3306)
- Redis (내부 6379)

### 2-2. 백그라운드 실행

```bash
cd infra
docker compose -f docker-compose.local.yml up -d --build
```

### 2-3. 로그 확인

```bash
# 전체 로그
docker compose -f docker-compose.local.yml logs -f

# 특정 서비스 로그
docker compose -f docker-compose.local.yml logs -f backend
```

### 2-4. 서비스 중지

```bash
cd infra
docker compose -f docker-compose.local.yml down
```

### 2-5. 볼륨까지 삭제 (DB 초기화)

```bash
cd infra
docker compose -f docker-compose.local.yml down -v
```

---

## 🔄 3. 소스코드 변경 시 반영 방법

### 📌 빠른 요약

**✅ 전부 Docker로 실행하고 코드만 수정하면 됩니다!**

| 작업 | 명령어                                                                  | 설명 |
|------|----------------------------------------------------------------------|------|
| **Frontend 코드 변경** | 없음                                                                   | 저장하면 자동 반영 ✨ |
| **AI 코드 변경** | `docker compose -f docker-compose.local.yml restart ai`              | 재시작으로 즉시 반영 |
| **Backend 코드 변경** | `docker compose -f docker-compose.local.yml restart backend`         | 재시작으로 즉시 반영 |
| **의존성 변경** | `docker compose -f docker-compose.local.yml build --no-cache [서비스명]` | 재빌드 필요 |

> **💡 핵심**: 소스코드만 변경할 때는 `--build` 재빌드가 **불필요**합니다!

---

### 현재 Volume Mount 설정 상태

| 서비스 | Volume Mount | 소스코드 변경 시 | 설명 |
|--------|--------------|------------------|------|
| **Frontend** | ✅ 설정됨 | ✅ **자동 반영** | Vite Hot Reload - 브라우저 자동 새로고침 |
| **AI** | ✅ 설정됨 | 🔄 **재시작 필요** | `restart ai` 명령어로 즉시 반영 |
| **Backend** | ✅ 설정됨 | 🔄 **재시작 필요** | `restart backend` 명령어로 즉시 반영 |

> **💡 핵심**: 재빌드(`--build`)는 **불필요**합니다! 간단한 `restart`만으로 코드 변경사항이 반영됩니다.

### 3-1. Frontend 소스코드 변경

**✅ 자동 반영** - Volume Mount + Vite Hot Reload
```bash
# Frontend 컨테이너가 실행 중이면 자동으로 Hot Reload
# 파일 저장 시 브라우저가 자동으로 새로고침됨
# 별도 작업 불필요!
```

**로그 확인:**
```bash
docker compose -f docker-compose.local.yml logs -f frontend
```

### 3-2. AI 소스코드 변경

**🔄 재시작 필요** - Volume Mount로 코드는 반영되지만 서버 재시작 필요
```bash
cd infra
# AI 컨테이너 재시작으로 변경사항 반영
docker compose -f docker-compose.local.yml restart ai
```

> **참고**: AI 서비스는 `--reload` 옵션이 활성화되어 있어 자동 재시작될 수 있지만, 확실한 반영을 위해 수동 재시작 권장

**로그 확인:**
```bash
docker compose -f docker-compose.local.yml logs -f ai
```

### 3-3. Backend 소스코드 변경

**🔄 재시작 필요** - Volume Mount로 코드는 반영되지만 서버 재시작 필요

**Docker로 실행 중인 경우:**
```bash
cd infra
# Backend 컨테이너 재시작으로 변경사항 반영
docker compose -f docker-compose.local.yml restart backend
```

> **참고**: Spring Boot DevTools가 설정되어 있어 클래스 변경 시 자동 재시작될 수 있지만, 확실한 반영을 위해 수동 재시작 권장

**로그 확인:**
```bash
docker compose -f docker-compose.local.yml logs -f backend
```

**IntelliJ에서 직접 실행하는 경우 (선택):**
```bash
# MySQL/Redis만 Docker로 실행
cd infra
docker compose -f docker-compose.local.yml up -d mysql redis

# IntelliJ에서 RefitApplication 실행
# → 코드 수정 시 즉시 반영 (Spring DevTools 활용)
```


### 3-4. 의존성 파일 변경 시

**Frontend (package.json 변경):**
```bash
cd infra
# node_modules는 이미 볼륨으로 분리되어 있으므로 재빌드 필요
docker compose -f docker-compose.local.yml build --no-cache frontend
docker compose -f docker-compose.local.yml up -d frontend
```

**Backend (build.gradle 변경):**
```bash
cd infra
# Gradle 캐시는 유지되지만 의존성 변경은 재빌드 필요
docker compose -f docker-compose.local.yml build --no-cache backend
docker compose -f docker-compose.local.yml up -d backend
```

**AI (requirements.txt 변경):**
```bash
cd infra
# Python 패키지는 이미지에 포함되므로 재빌드 필요
docker compose -f docker-compose.local.yml build --no-cache ai
docker compose -f docker-compose.local.yml up -d ai
```

### 3-5. 전체 재빌드

**모든 서비스 재빌드:**
```bash
cd infra
docker compose -f docker-compose.local.yml up -d --build
```

**완전 초기화 후 재빌드:**
```bash
cd infra
docker compose -f docker-compose.local.yml down -v
docker compose -f docker-compose.local.yml up -d --build
```

---

## 🔧 문제 해결

### IntelliJ에서 DB 연결 실패

**에러**: `Unable to determine Dialect without JDBC metadata`

**해결 방법:**
1. MySQL 컨테이너가 실행 중인지 확인
   ```bash
   docker ps | grep mysql
   ```

2. `backend/env/.env.local` 파일 확인
   ```env
   DB_URL=jdbc:mysql://127.0.0.1:3307/re_fit?serverTimezone=UTC&useUnicode=true&characterEncoding=UTF-8
   ```

3. IntelliJ 재시작 후 Gradle 동기화
   ```bash
   ./gradlew clean build
   ```

### Docker Compose 빌드 실패

**해결 방법:**
```bash
# 캐시 없이 다시 빌드
docker compose -p refit -f docker-compose.local.yml build --no-cache

# 이미지 삭제 후 재빌드
docker compose -p refit -f docker-compose.local.yml down --rmi all
docker compose -p refit -f docker-compose.local.yml up --build
```

---

## 환경 변수 파일 위치

- **Backend**: `backend/env/.env.local`
- **AI**: `ai/.env`
- **Infra (MySQL)**: `infra/env/.env.local`
