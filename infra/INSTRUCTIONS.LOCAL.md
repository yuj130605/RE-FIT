### 도커 실행시 써야할 명령어

```bash
cd infra
docker compose -f docker-compose.local.yml --env-file ./env/.env.local -p refit down -v
```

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
