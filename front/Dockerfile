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

COPY --from=builder /app/dist /usr/share/nginx/html

# 템플릿

# 템플릿 디렉토리 생성 및 설정 파일 작성
RUN mkdir -p /etc/nginx/templates && \
  printf 'server {\n\
  listen ${FRONTEND_SERVER_PORT};\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
  try_files $uri $uri/ /index.html;\n\
  }\n\
  }\n' > /etc/nginx/templates/default.conf.template

# nginx:alpine에는 /etc/nginx/templates/*.template 을
# 시작 시 envsubst로 처리해주는 메커니즘이 있는 버전들이 많습니다.
# (없다면 아래 방법 B로 가세요)

EXPOSE ${FRONTEND_SERVER_PORT:-8083}

