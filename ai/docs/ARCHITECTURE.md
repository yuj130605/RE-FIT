# FastAPI AI 서버 설계

## API 명세

### 1. `POST /api/v1/closet/analyze`
**옷장 아이템 분석 + 무신사 유사 상품 검색**

```json
// Request
{
  "clothesId": 123,
  "imageUrl": "https://..."
}

// Response
{
  "clothesId": 123,
  "embeddedVector": [0.123, ...],  // 512차원 - 백엔드에서 MySQL 저장
  "matchedMusinsaItems": [
    {"musinsaProductId": 3895633, "similarityScore": 0.87, "rank": 1}
  ]
}
```

---

### 2. `POST /api/v1/market/similar`
**벡터 기반 유사 판매 상품 검색**

- POST 사용 이유: 512차원 벡터(5~10KB)는 URL 길이 제한 초과

```json
// Request
{
  "anchorVector": [0.123, ...],  // 512차원
  "categoryId": 1,
  "gender": "MALE",
  "limit": 10
}

// Response
{
  "marketItems": [
    {"clothesId": 101, "similarityScore": 0.82, "rank": 1}
  ]
}
```

---

### 3. `POST /api/v1/avatar/generate`
**아바타 생성**

```json
// Request
{
  "userId": 123,
  "imgUrl": "https://...",
  "gender": "MALE",      // enum: MALE, FEMALE
  "height": 175,
  "weight": 70,
  "bodyType": "NORMAL"   // enum: SLIM, NORMAL, MUSCULAR, CHUBBY
}

// Response
{
  "avatarImgUrl": "https://...",
  "userId": 123
}
```

> **파일 저장 형식**:
> - 경로: `ai/app/generated_avatars/avatar_user_{userId}.png`
> - 동일 userId로 재생성 시 기존 파일 덮어씀

---

### 4. `POST /api/v1/fitting/simulate`
**피팅 시뮬레이션**

```json
// Request
{
  "avatarImgUrl": "https://...",
  "clothingItems": [
    {"category": "상의", "imageUrl": "https://..."},
    {"category": "하의", "imageUrl": "https://..."}
  ]
}

// Response
{
  "resultImageUrl": "https://..."
}
```

> **Note**: `category`는 자유 문자열입니다. (예: `"TOP"`, `"BOTTOM"`, `"상의"`, `"하의"` 등)

> **파일 저장 형식**:
> - 경로: `ai/app/fitting_results/fitting_{uuid8자리}.png`
> - 매 요청마다 새 파일 생성 (UUID 기반)

---

## 우선순위

| 순위 | API | 상태 |
|------|-----|------|
| P0 | `/api/v1/closet/analyze` | 🔲 |
| P1 | `/api/v1/market/similar` | 🔲 |
| P2 | `/api/v1/avatar/generate` | 🔲 |
| P2 | `/api/v1/fitting/simulate` | 🔲 |
