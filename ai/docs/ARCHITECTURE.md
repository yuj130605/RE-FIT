# FastAPI AI 서버 설계

## API 명세

### 1. `POST /api/v1/closet/analyze`
**옷장 아이템 분석 + 무신사 유사 상품 검색**

```json
// Request
{
  "clothesId": 123,
  "imageUrl": "https://...",
  "majorCategory" : "아우터",
  "subCategory" : "나일론/코치 재킷",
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
**Step 3: 스냅 기반 대체 매물 추천**

- 무신사 아이템의 임베딩을 조회하여 유사한 판매 상품(market_items) 검색
- 카테고리 필터링 적용

```json
// Request
{
  "snaps": [
    {
      "snapId": 1234,
      "musinsaItems": [
        {"musinsaProductId": 111111, "majorCategory": "상의", "subCategory": "후드 티셔츠"},
        {"musinsaProductId": 222222, "majorCategory": "바지", "subCategory": "기타 하의"}
      ]
    },
    {
      "snapId": 5678,
      "musinsaItems": [
        {"musinsaProductId": 333333, "majorCategory": "신발", "subCategory": "스포츠화"}
      ]
    }
  ],
  "limit": 3
}

// Response
{
  "recommendations": [
    {
      "snapId": 1234,
      "recommendedItems": [
        {
          "musinsaProductId": 111111,
          "replaceItems": [
            {"clothesId": 444444, "similarityScore": 0.563},
            {"clothesId": 555555, "similarityScore": 0.459}
          ]
        },
        {
          "musinsaProductId": 222222,
          "replaceItems": [
            {"clothesId": 666666, "similarityScore": 0.653}
          ]
        }
      ]
    },
    {
      "snapId": 5678,
      "recommendedItems": [
        {
          "musinsaProductId": 333333,
          "replaceItems": [
            {"clothesId": 777777, "similarityScore": 0.512}
          ]
        }
      ]
    }
  ]
}
```

---

### 3. `PATCH /api/v1/market/{clothesId}/metadata`
**market_items 메타데이터 수정 (부분 업데이트)**

- 벡터스토어에 저장된 유저 판매 상품의 메타데이터만 수정
- 임베딩은 유지되고 전달된 필드만 업데이트

```json
// Request (수정할 필드만 전송)
{
  "price": 50000,
  "isPrivate": 1,
  "size": "M",
  "name": "수정된 상품명",
  "category": "상의",
  "subCategory": "니트/스웨터"
}

// Response
{
  "success": true,
  "clothesId": 123,
  "updatedFields": ["price", "is_private", "size", "name", "category", "sub_category"]
}
```

> **Note**: 모든 필드는 Optional이므로 하나만 수정해도 됩니다.

---

### 4. `POST /api/v1/avatar/generate`
**아바타 생성**

```json
// Request
{
  "userId": 123,
  "imgBase64": "base64_encoded_image...",  // Base64 인코딩된 사용자 사진
  "gender": "M",                           // enum: M, F
  "height": 175.0,
  "weight": 70.0,
  "bodyTypeId": 2,                         // 1=SLIM, 2=NORMAL, 3=MUSCULAR, 4=CHUBBY, 5=OBESE
  "realismLevel": 3                        // 1=픽셀아트, 2=스타일화(3D), 3=실사 (기본값)
}

// Response
{
  "avatarImgUrl": "https://...",
  "userId": 123
}
```

**realismLevel 옵션:**
| 값 | 스타일 | 설명 |
|----|--------|------|
| 1 | PIXEL_ART | 스타듀밸리 스타일 픽셀아트 |
| 2 | STYLIZED | 3D 게임 캐릭터 스타일 |
| 3 | REALISTIC | 실사 얼굴 + 조명 조화 (기본값) |

> **저장 위치**:
> - S3: `s3://{bucket}/{prefix}avatars/avatar_user_{userId}.webp`
> - 동일 userId로 재생성 시 기존 파일 덮어씀

---

### 5. `POST /api/v1/fitting/simulate`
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

> **저장 위치**:
> - S3: `s3://{bucket}/{prefix}fittings/fitting_{uuid8자리}.webp`
> - 매 요청마다 새 파일 생성 (UUID 기반)

---

## 우선순위

| 순위 | API | 상태 |
|------|-----|------|
| P0 | `/api/v1/closet/analyze` | ✅ |
| P1 | `/api/v1/market/similar` | ✅ |
| P1 | `/api/v1/market/{clothesId}/metadata` | ✅ |
| P2 | `/api/v1/avatar/generate` | ✅ |
| P2 | `/api/v1/fitting/simulate` | ✅ |
