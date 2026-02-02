### 도커 실행시 써야할 명령어

### 서버 끄기
```bash
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit down
```

################### 
# 주의 데이터 날리는 서버 끄기
```bash
cd infra
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit down -v
```
###################

# 서버 실행
```bash
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit up -d 
```

# 서버 빌드 후 실행 (yaml, env, 의존성 등 환경 설정 등이 바뀌면 이걸로)
```bash
cd infra
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit up --build -d 
```

# 개별 종료
```bash
cd infra
```
###################

# 서버 개별 실행 (backend_alone의 자리에 각 서비스명 입력)
```bash
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit up -d backend_alone
```

# 서버 개별 빌드 포함 실행 (backend_alone의 자리에 각 서비스명 입력)
```bash
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit up --build -d backend_alone
```

####  Backend 로그 확인 (디버그용)
```bash
docker logs -f refit-backend-1
```

####  ai 로그 확인 (디버그용)
```bash
docker logs -f refit-ai-1
```

####  frontend 로그 확인 (디버그용) 
```bash
docker logs -f refit-frontend-1
```