# Refit 실행 가이드 (Local / Server)

이 문서는 Refit 프로젝트를 **Docker Compose**로  
로컬 환경과 서버(EC2, prod)에서 실행하는 방법만 정리합니다.

> ⚠️ env 파일(`env/.env.local`, `env/.env.prod`)은 **이미 생성되어 있다고 가정**합니다.
## env 파일 위치
각 개발폴더 내 env폴더 생성

.env.local == 로컬, env.prod == 운영


---

## 1. 사전 준비

- Docker 설치
- IntelliJ IDEA (또는 다른 IDE)

### 1-1. IntelliJ 설정

#### 환경 변수 로드 방법

프로젝트는 **spring-dotenv** 라이브러리를 사용하여 `.env` 파일을 자동으로 로드합니다.

1. **로컬 개발 시**: `backend/.env` 파일이 자동으로 로드됩니다
2. 파일이 없다면 `env/.env.local`을 복사하여 `.env`로 만들고, 호스트를 수정하세요:
   ```
   DB_URL=jdbc:mysql://localhost:3307/refit?...
   REDIS_HOST=localhost
   ```
3. 서버 빌드 방법
```bash
set -a
source .env.prod
set +a
```
```bash
./gradlew clean build --no-daemon

```

#### Gradle 동기화
1. IntelliJ에서 `build.gradle` 파일 열기
2. 우측 상단의 Gradle 아이콘 클릭 또는 `Ctrl+Shift+O`
3. 의존성 다운로드 완료 대기

#### 문제 해결

**에러**: `Unable to determine Dialect without JDBC metadata`
- **원인**: 환경 변수가 로드되지 않음
- **해결**:
  1. `backend/.env` 파일이 존재하는지 확인
  2. IntelliJ를 재시작
  3. Gradle을 다시 동기화: "./gradlew clean build"
  4. MySQL, Redis 컨테이너가 실행 중인지 확인

---

## 2. 로컬 환경 실행

```bash 
cd infra
docker compose --env-file ../backend/env/.env.local up -d mysql redis

```

## 2-0 db삭제후 재실행
```bash
cd infra
docker compose --env-file ../backend/env/.env.local down -v
```

```bash
docker compose --env-file ../backend/env/.env.local up -d mysql redis

```

# 아직 구현 안됨 

### 2-1. 전체 서비스 실행 (빌드 포함)

```bash
cd infra
docker compose --env-file ../backend/env/.env.local up --build

```

### 2-2. 백그라운드 실행
```bash 
cd infra
docker compose --env-file ../backend/env/.env.local up -d --build

```

## 3. 서버(prod) 실행
### 3-1. 그냥 실행 (컨테이너 유지, 교체 없음)
```bash 
cd infra
docker compose --env-file ../backend/env/.env.prod up -d

```

### 3-2. (이미지 재빌드 + 컨테이너 교체)
```bash 
cd infra
docker compose --env-file ../backend/env/.env.prod up -d --build

```

### 3-3. 재배포
```bash
cd infra
docker compose down
docker compose --env-file ../backend/env/.env.prod up -d --build

```

### 4. 종료
```bash 
cd infra
docker compose down
```