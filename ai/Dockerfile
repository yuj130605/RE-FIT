# ============================================================
# Re-Fit AI Server Dockerfile
# ============================================================
# 용도: FastAPI 기반 AI 서버 (패션 추천/가상 피팅)
# Python: 3.10.19
# GPU: CUDA 12.4 (torch 2.6.0+cu124)
# ============================================================

# syntax=docker/dockerfile:1

# ============================================================
# Stage 1: Builder (의존성 설치)
# ============================================================
FROM python:3.10.19-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# 빌드 도구 설치
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    git \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# requirements 복사 및 설치
COPY requirements.txt /app/requirements.txt

RUN python -m pip install --upgrade pip \
    && pip install --no-cache-dir -r /app/requirements.txt

# ============================================================
# Stage 2: Development (개발 서버)
# ============================================================
FROM python:3.10.19-slim AS development

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# 런타임 라이브러리 설치
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 libgl1 libgomp1 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# 패키지 복사
COPY --from=builder /usr/local/lib/python3.10/site-packages /usr/local/lib/python3.10/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# 소스코드 복사 없음 (Volume Mount 사용)

# 캐시 디렉토리 환경변수 설정
ENV HF_HOME=/app/.cache/huggingface \
    TRANSFORMERS_CACHE=/app/.cache/huggingface \
    TORCH_HOME=/app/.cache/torch

# 캐시 디렉토리 생성 및 권한 완전 개방 (호스트 볼륨 마운트 권한 충돌 방지)
RUN mkdir -p /app/.cache /app/chromadb_bgrm \
    && chmod -R 777 /app/.cache \
    && chmod -R 777 /app/chromadb_bgrm

EXPOSE ${AI_SERVER_PORT:-8082}

CMD uvicorn app.main:app --host 0.0.0.0 --port ${AI_SERVER_PORT:-8082} --reload


# ============================================================
# Stage 3: Production (프로덕션 런타임)
# ============================================================
FROM python:3.10.19-slim AS production

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# 런타임 라이브러리 설치
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 libgl1 libgomp1 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# 패키지 복사
COPY --from=builder /usr/local/lib/python3.10/site-packages /usr/local/lib/python3.10/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# 데이터 및 소스코드 복사
COPY ./app /app/app
COPY ./data /app/data
COPY ./chromadb_bgrm /app/chromadb_bgrm
COPY ./docs /app/docs
COPY ./prototype /app/prototype

# 캐시 디렉토리 환경변수 설정
ENV HF_HOME=/app/.cache/huggingface \
    TRANSFORMERS_CACHE=/app/.cache/huggingface \
    TORCH_HOME=/app/.cache/torch

# 캐시 디렉토리 생성 및 권한 완전 개방
RUN mkdir -p /app/.cache /app/chromadb_bgrm \
    && chmod -R 777 /app/.cache \
    && chmod -R 777 /app/chromadb_bgrm

EXPOSE ${AI_SERVER_PORT:-8082}

# 헬스체크 (프로덕션용)
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${AI_SERVER_PORT:-8082}/health')" || exit 1

# 워커 2개로 CPU 작업 병렬 처리
CMD uvicorn app.main:app --host 0.0.0.0 --port ${AI_SERVER_PORT:-8082} --workers 2
