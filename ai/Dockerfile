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
# Stage 2: Runtime (실행 환경)
# ============================================================
FROM python:3.10.19-slim


# 환경변수
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1

# Huggingface/Chroma 캐시 경로 설정
ENV HF_HOME=/app/.cache/huggingface \
    TRANSFORMERS_CACHE=/app/.cache/huggingface \
    CHROMA_DB_DIR=/app/.chroma

WORKDIR /app

# 런타임 라이브러리만 설치 (빌드 도구 제외)
RUN apt-get update && apt-get install -y --no-install-recommends \
      libglib2.0-0 \
      libgl1 \
      libgomp1 \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Builder 스테이지에서 Python 패키지 복사
COPY --from=builder /usr/local/lib/python3.10/site-packages /usr/local/lib/python3.10/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# 데이터 파일만 복사 (소스코드는 볼륨 마운트로 처리)
COPY ./data /app/data
COPY ./docs /app/docs
COPY ./prototype /app/prototype

# ChromaDB 및 캐시 디렉토리 생성 (권한 설정)
RUN mkdir -p /app/.cache/huggingface /app/chromadb_bgrm \
    && chmod -R 755 /app

# 비루트 사용자 생성 (보안 강화)
RUN groupadd -r appuser && useradd -r -g appuser appuser \
    && chown -R appuser:appuser /app

USER appuser

# 포트 노출 (환경변수로 설정 가능)
EXPOSE ${AI_SERVER_PORT:-8082}

# 헬스체크 (FastAPI /health 엔드포인트)
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${AI_SERVER_PORT:-8082}/health')" || exit 1

# 실행 명령 (환경변수로 포트 설정)
CMD uvicorn app.main:app --host 0.0.0.0 --port ${AI_SERVER_PORT:-8082} --reload
