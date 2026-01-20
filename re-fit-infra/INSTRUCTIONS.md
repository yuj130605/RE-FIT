# Refit 실행 가이드 (Local / Server)

이 문서는 Refit 프로젝트를 **Docker Compose**로  
로컬 환경과 서버(EC2, prod)에서 실행하는 방법만 정리합니다.

> ⚠️ env 파일(`env/.env.local`, `env/.env.prod`)은 **이미 생성되어 있다고 가정**합니다.

---

## 1. 사전 준비

- Docker 설치

---

## 2. 로컬 환경 실행

```bash 
cd re-fit-infra
docker compose --env-file ../env/.env.local up -d mysql redis
```


# 아직 구현 안됨 

### 2-1. 전체 서비스 실행 (빌드 포함)

```bash
cd re-fit-infra
docker compose --env-file ../env/.env.local up --build
```

### 2-2. 백그라운드 실행
```bash 
cd re-fit-infra
docker compose --env-file ../env/.env.local up -d --build
```

## 3. 서버(prod) 실행
### 3-1. 그냥 실행 (컨테이너 유지, 교체 없음)
```bash 
cd re-fit-infra
docker compose --env-file ../env/.env.prod up -d
```

### 3-2. (이미지 재빌드 + 컨테이너 교체)
```bash 
cd re-fit-infra
docker compose --env-file ../env/.env.prod up -d --build
```

### 3-1. 재배포
```bash
cd re-fit-infra
docker compose down
docker compose --env-file ../env/.env.prod up -d --build
```

### 4. 종료
```bash 
cd re-fit-infra
docker compose down
```