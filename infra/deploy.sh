#!/bin/bash

# ============================================================
# 무중단 배포 스크립트 (Blue/Green Deployment)
# ============================================================

# .env 파일 절대 경로 (서버 원본 - Git에 포함되지 않는 시크릿 파일)
SERVER_ENV_PATH="/home/ubuntu/IdeaProjects/S14P11B206/infra/env/.env.prod"
LOCAL_ENV_PATH="./env/.env.prod"

# AI 데이터 절대 경로 (서버 원본 - Git에 포함되지 않는 대용량/로컬 데이터)
SERVER_AI_DATA_PATH="/home/ubuntu/IdeaProjects/S14P11B206/ai/app/chromadb_bgrm"
WORKSPACE_AI_DATA_PATH="../ai/app/chromadb_bgrm"

echo "🚀 배포 시작: $(date)"

# 0. 환경변수 파일 준비 (복사)
echo "환경변수 파일 로드 중..."
mkdir -p ./env
if [ -f "$SERVER_ENV_PATH" ]; then
    cp "$SERVER_ENV_PATH" "$LOCAL_ENV_PATH"
    echo ".env 파일 복사 완료: $SERVER_ENV_PATH -> $LOCAL_ENV_PATH"
else
    echo "⚠️ 원본 .env 파일을 찾을 수 없습니다: $SERVER_ENV_PATH"
    echo "배포를 중단하지 않으나, 컨테이너 실행 시 오류가 발생할 수 있습니다."
fi

# 0-1. AI 학습 데이터(ChromaDB) 복사
echo "AI 데이터(ChromaDB) 로드 중..."
# 없을 때만 복사 (수동 관리)
# sudo 권한 문제로 인해 복사 로직 주석 처리 (Docker Compose에서 절대 경로 볼륨 마운트 사용)
# if [ ! -d "$WORKSPACE_AI_DATA_PATH" ] || [ -z "$(ls -A "$WORKSPACE_AI_DATA_PATH" 2>/dev/null)" ]; then
#     echo "AI 데이터(ChromaDB)가 없어서 서버 원본에서 복사합니다..."
#     if [ -d "$SERVER_AI_DATA_PATH" ]; then
#         mkdir -p "$WORKSPACE_AI_DATA_PATH" || true
#         
#         # 경로 동일 여부 체크 (서버 수동 실행 시 덮어쓰기 방지)
#         SERVER_REAL=$(readlink -f "$SERVER_AI_DATA_PATH")
#         WORKSPACE_REAL=$(readlink -f "$WORKSPACE_AI_DATA_PATH")
#         
#         if [ "$SERVER_REAL" == "$WORKSPACE_REAL" ]; then
#             echo "ℹ️ 원본과 대상 경로가 동일합니다. 복사를 건너뜁니다."
#         else
#             # 권한 문제 해결을 위해 sudo 사용 및 권한 777 부여 (다음 빌드 시 삭제 가능하도록)
#             sudo cp -r "$SERVER_AI_DATA_PATH"/. "$WORKSPACE_AI_DATA_PATH/"
#             sudo chmod -R 777 "$WORKSPACE_AI_DATA_PATH"
#             echo "AI 데이터 복사 및 권한 설정(777) 완료: $SERVER_AI_DATA_PATH -> $WORKSPACE_AI_DATA_PATH"
#         fi
#     else
#         echo "⚠️ 원본 AI 데이터를 찾을 수 없습니다: $SERVER_AI_DATA_PATH"
#     fi
# else
#     echo "AI 데이터(ChromaDB)가 이미 존재하므로 복사를 건너뜁니다."
# fi

# 0.1 Nginx 설정 파일 초기화 (없으면 생성)
# 이 파일이 없으면 Nginx가 시작하자마자 죽어서(Crash) 배포가 실패함
if [ ! -f "./nginx/service-url.inc" ]; then
    echo "nginx/service-url.inc 파일이 없습니다. 기본값(Blue)으로 생성합니다.."
    mkdir -p ./nginx
    cat > ./nginx/service-url.inc <<EOF
set \$backend_url "backend-blue:8081";
set \$frontend_url "frontend-blue:8083";
set \$ai_url "ai-blue:8082";
EOF
fi

# 0. 공통 인프라 및 기존 레거시 정리
echo "initializing..."

# (1) 레거시 Prod 컨테이너가 있다면 종료 (초기 전환 시에만 동작)
if docker ps --format "{{.Names}}" | grep -q "infra-backend-1"; then
    echo "legacy prod container detected, stopping..."
    docker compose --env-file "$LOCAL_ENV_PATH" -f docker-compose.prod.yml down
fi

# (2) 공통 인프라(DB, Redis, Nginx) 확인 및 실행
if [ -z "$(docker ps --format '{{.Names}}' | grep 'nginx-proxy')" ]; then
    echo "common infra (nginx, db, redis) not running, starting..."
    docker compose --env-file "$LOCAL_ENV_PATH" -f docker-compose.common.yml up -d

# Nginx 설정 변경 적용을 위해 강제 재시작
echo "restarting nginx to apply configs..."
docker compose --env-file "$LOCAL_ENV_PATH" -f docker-compose.common.yml restart nginx-proxy
    
    echo "waiting for db/nginx initialization (30s)..."
    sleep 30
else
    echo "common infra is already running.."
fi

# Nginx 설정 변경 적용을 위해 강제 재생성 (설정 파일 반영 보장)
echo "recreating nginx to ensure new config..."
docker compose --env-file "$LOCAL_ENV_PATH" -f docker-compose.common.yml up -d --force-recreate nginx

# 1. 현재 실행 중인 환경 확인 (Blue가 켜져 있는지 확인)
IS_BLUE=$(docker ps --format "{{.Names}}" | grep -E "^backend-blue$")

if [ -z "$IS_BLUE" ]; then
    echo "current status: Green -> Blue deployment"
    TARGET_COLOR="blue"
    TARGET_PORT="8081"
    STOP_COLOR="green"
    STOP_COMPOSE="docker-compose.green.yml"
    START_COMPOSE="docker-compose.blue.yml"
else
    echo "current status: Blue -> Green deployment"
    TARGET_COLOR="green"
    TARGET_PORT="8084"
    STOP_COLOR="blue"
    STOP_COMPOSE="docker-compose.blue.yml"
    START_COMPOSE="docker-compose.green.yml"
fi

echo "target environment: $TARGET_COLOR (Port: $TARGET_PORT)"

# 2. 새로운 버전 빌드 및 실행
echo "building and starting containers..."
# 빌드 시 환경변수 주입을 위해 --build-arg 대신 env_file이 동작하도록 함
# -p 옵션으로 프로젝트 이름을 명시하여 Blue/Green 간의 간섭 방지
docker compose -p "refit-$TARGET_COLOR" --env-file "$LOCAL_ENV_PATH" -f $START_COMPOSE build && \
docker compose -p "refit-$TARGET_COLOR" --env-file "$LOCAL_ENV_PATH" -f $START_COMPOSE up -d

if [ $? -ne 0 ]; then
    echo "deployment failed: error during container startup"
    exit 1
fi

# 3. Health Check (새로운 서버가 정상적으로 떴는지 확인)
echo "waiting for server to start (30s)..."
sleep 30

# 간단하게 백엔드 포트가 열려있는지 확인 (실제로는 /health API 호출 권장)
# 여기서는 단순히 sleep 후 진행하지만, 더 견고하게 하려면 curl로 확인해야 함

echo "health check passed (assumed)"

# 4. Nginx 설정 변경 및 리로드
echo "updating nginx proxy config..."

# backend-blue / backend-green 호스트네임 사용
# frontend, ai 도 동일한 suffix 사용

if [ "$TARGET_COLOR" == "blue" ]; then
    # Blue로 전환
    cat > ./nginx/service-url.inc <<EOF
set \$backend_url "backend-blue:8081";
set \$frontend_url "frontend-blue:8083";
set \$ai_url "ai-blue:8082";
EOF
else
    # Green으로 전환
    cat > ./nginx/service-url.inc <<EOF
set \$backend_url "backend-green:8084";
set \$frontend_url "frontend-green:8085";
set \$ai_url "ai-green:8086";
EOF
fi

# Nginx 컨테이너에게 설정 리로드 시그널 전송
docker exec nginx-proxy nginx -s reload

if [ $? -ne 0 ]; then
    echo "nginx reload failed! (keeping previous version)"
    # 여기서 롤백 로직을 추가할 수도 있음 (새 컨테이너 중지 등)
    exit 1
fi

echo "traffic switching complete ($TARGET_COLOR)"

# 5. 기존 버전 종료 (Graceful Shutdown)
echo "stopping old environment ($STOP_COLOR)..."
docker compose -p "refit-$STOP_COLOR" --env-file "$LOCAL_ENV_PATH" -f $STOP_COMPOSE down

# 6. 불필요한 이미지 정리
docker image prune -f

echo "deploy finished: $(date)"

# [추가] GitLab CI 권한 문제 해결을 위해 생성된 파일 소유권 변경 (Docker가 만든 파일 권한 해제)
if [ -d "./certbot" ]; then
    # sudo를 사용하여 현재 사용자로 소유권 변경 (비밀번호 없이 sudo 가능해야 함)
    sudo chown -R $USER:$USER ./certbot 2>/dev/null || true
fi
if [ -d "./nginx" ]; then
    sudo chown -R $USER:$USER ./nginx 2>/dev/null || true
fi
