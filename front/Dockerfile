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

ARG VITE_API_BASE_URL
ARG VITE_OAUTH_REDIRECT_URI
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_OAUTH_REDIRECT_URI=$VITE_OAUTH_REDIRECT_URI

# 프로덕션 빌드
RUN npm run build

# ============================================================
# Stage 3: Production (Nginx 정적 서빙)
# ============================================================
FROM nginx:alpine AS production

COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx 템플릿 생성 (환경 변수 치환용)
RUN mkdir -p /etc/nginx/templates && \
    cat > /etc/nginx/templates/default.conf.template <<'EOF'
server {
    listen ${FRONTEND_SERVER_PORT};
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

# 환경 변수 기본값 설정
ENV FRONTEND_SERVER_PORT=8083

EXPOSE 8083
