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

---

### 4. `POST /api/v1/fitting/simulate`
**피팅 시뮬레이션**

```json
// Request
{
  "avatarImgUrl": "string",
  "clothingItems": [
    {
      "category": "TOP",
      "imageUrl": "string"
    }
  ]
}

// Response
{
  "resultImageUrl": "https://..."
}
```

---

## 우선순위

| 순위 | API | 상태 |
|------|-----|------|
| P0 | `/api/v1/closet/analyze` | 🔲 |
| P1 | `/api/v1/market/similar` | 🔲 |
| P2 | `/api/v1/avatar/generate` | 🔲 |
| P2 | `/api/v1/fitting/simulate` | 🔲 |
