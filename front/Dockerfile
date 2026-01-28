# ============================================================
# Re-Fit Frontend Dockerfile (React + Vite)
# ============================================================
# 2-Stage 빌드: 개발 + 프로덕션
# ============================================================

# ============================================================
# Stage 1: Development (개발 서버)
# ============================================================
FROM node:20-alpine AS development

WORKDIR /app

# package.json 복사 및 의존성 설치
COPY package*.json ./
RUN npm ci

# 소스 복사
COPY . .

# 개발 서버 실행 (Vite)
EXPOSE 8083
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "8083"]

# ============================================================
# Stage 2: Builder (프로덕션 빌드)
# ============================================================
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# 프로덕션 빌드
RUN npm run build

# ============================================================
# Stage 3: Production (Nginx 정적 서빙)
# ============================================================
FROM nginx:alpine AS production

# 빌드된 파일 복사
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx 설정 템플릿 생성 (SPA용 fallback)
# FRONTEND_SERVER_PORT는 docker-compose에서 환경변수로 주입됨
RUN echo 'server { \
    listen ${FRONTEND_SERVER_PORT}; \
    root /usr/share/nginx/html; \
    index index.html; \
    location / { \
        try_files $$uri $$uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf.template

# 환경변수를 Nginx 설정에 적용하는 스크립트
RUN echo '#!/bin/sh\n\
envsubst "\$FRONTEND_SERVER_PORT" < /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf\n\
exec nginx -g "daemon off;"' > /docker-entrypoint.sh && \
    chmod +x /docker-entrypoint.sh

CMD ["/docker-entrypoint.sh"]
