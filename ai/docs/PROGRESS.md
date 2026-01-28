# AI 서버 구현 현황

## ✅ 완료

| 항목 | 상태 |
|------|------|
| 프로젝트 구조 | ✅ |
| 서버 실행 + `/health` | ✅ |
| ChromaDB 연결 | ✅ |
| API 스키마 정의 | ✅ |
| `/api/v1/closet/analyze` | ✅ |
| `/api/v1/market/similar` | ✅ |
| `/api/v1/market/{clothesId}/metadata` | ✅ (메타데이터 부분 수정) |
| `/api/v1/avatar/generate` | ✅ (Gemini 3 Pro) |
| `/api/v1/fitting/simulate` | ✅ (Gemini 3 Pro) |

---

## ✅ S3 연동 (완료)

아바타/피팅 결과 이미지가 S3에 자동 업로드됩니다.

**설정 방법:**
```bash
# .env 파일에 AWS 자격 증명 설정
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=ap-northeast-2
S3_BUCKET=your_bucket_name
S3_PREFIX=refit/image/ai/
```

**저장 경로:**
- 아바타: `s3://{bucket}/{prefix}avatars/avatar_user_{userId}.webp`
- 피팅: `s3://{bucket}/{prefix}fittings/fitting_{uuid}.webp`

> ⚠️ S3 설정 필수 (미설정 시 에러 발생)

### 프롬프트 튜닝
- 아바타 얼굴 합성 품질 개선
- 피팅 시 옷 레이어링/핏 개선
- 현재 프롬프트가 100% 일관된 결과를 보장하지 않음

### 에러 핸들링
- Gemini API 요청 실패 시 재시도 로직
- 이미지 URL 접근 실패 처리

---

## 🚀 서버 실행

```bash
cd ai
source .venv/Scripts/activate  # Windows

# 의존성 설치
pip install -r requirements.txt

# 서버 실행
uvicorn app.main:app --reload --port 8000

# API 문서: http://localhost:8000/docs
```
