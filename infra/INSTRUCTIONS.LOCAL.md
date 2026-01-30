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

```bash
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit up -d 
```

```bash
cd infra
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit up --build -d 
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