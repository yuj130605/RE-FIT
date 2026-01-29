# Refit 로컬 개발 가이드

Docker Compose를 사용한 **로컬 개발 환경** 실행 가이드입니다.

---

## 📋 사전 준비

- Docker Desktop 설치
- IntelliJ IDEA (선택)

---

## 🚀 1. IntelliJ로 개별 서비스 개발

### 1-1. MySQL과 Redis만 Docker로 실행

#### 방법 1: MySQL + Redis만 실행 (권장)

```bash
cd infra
docker-compose -f docker-compose.local.yml up -d mysql redis
```

이렇게 하면:
- **MySQL**: `localhost:3307`로 접근 가능
- **Redis**: `localhost:6379`로 접근 가능

#### 방법 2: 각 컨테이너 개별 실행

**Frontend만 실행:**
```bash
cd infra
docker-compose -f docker-compose.local.yml up -d frontend
```
- `http://localhost:8083` 접근 가능

**Backend만 실행:**
```bash
cd infra
docker-compose -f docker-compose.local.yml up -d backend
```
> ⚠️ Backend는 MySQL과 Redis에 의존하므로, 이 명령어를 실행하면 MySQL과 Redis도 함께 시작됩니다.
- `http://localhost:8081` 접근 가능

**AI 서비스만 실행:**
```bash
cd infra
docker-compose -f docker-compose.local.yml up -d ai
```
- `http://localhost:8082` 접근 가능

**Nginx + 전체 스택 실행:**
```bash
cd infra
docker-compose -f docker-compose.local.yml up -d nginx
```
> ⚠️ Nginx는 Backend, AI, Frontend에 의존하므로, 이 명령어를 실행하면 모든 서비스가 시작됩니다.
- `http://localhost:81` 접근 가능

**컨테이너 상태 확인:**
```bash
docker-compose -f docker-compose.local.yml ps
```

**로그 확인:**
```bash
# 전체 로그
docker-compose -f docker-compose.local.yml logs -f

# 특정 서비스 로그
docker-compose -f docker-compose.local.yml logs -f frontend
docker-compose -f docker-compose.local.yml logs -f backend
```

**개별 컨테이너 중지:**
```bash
docker-compose -f docker-compose.local.yml stop frontend
docker-compose -f docker-compose.local.yml stop backend
```

### 1-2. IntelliJ에서 Backend 실행

1.  IntelliJ에서 `RefitApplication` 실행

2. `http://localhost:8081` 접근 가능

### 1-3. DB 초기화 (필요 시)

```bash
cd infra
docker-compose -f docker-compose.local.yml -p refit down -v
```

```bash
docker-compose -f docker-compose.local.yml -p refit up -d
```

---

## 🐳 2. Docker Compose로 전체 스택 실행

### 2-1. 전체 서비스 실행 (빌드 포함)

```bash
cd infra
docker-compose -f docker-compose.local.yml up --build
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
docker-compose -f docker-compose.local.yml up -d --build
```

### 2-3. 로그 확인

```bash
# 전체 로그
docker-compose -f docker-compose.local.yml logs -f

# 특정 서비스 로그
docker-compose -f docker-compose.local.yml logs -f backend
```

### 2-4. 서비스 중지

```bash
cd infra
docker-compose -f docker-compose.local.yml down
```

### 2-5. 볼륨까지 삭제 (DB 초기화)

```bash
cd infra
docker-compose -f docker-compose.local.yml down -v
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
docker-compose -p refit -f docker-compose.local.yml build --no-cache

# 이미지 삭제 후 재빌드
docker-compose -p refit -f docker-compose.local.yml down --rmi all
docker-compose -p refit -f docker-compose.local.yml up --build
```

---

## 📁 환경 변수 파일 위치

- **Backend**: `backend/env/.env.local`
- **AI**: `ai/.env`
- **Infra (MySQL)**: `infra/env/.env.local`
