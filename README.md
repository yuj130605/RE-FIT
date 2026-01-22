# RE:FIT 프로젝트

## 백엔드 프로젝트 아키텍처

```
refit/
├── common/          # 공통 모듈
│   ├── exception/   # 예외 처리
│   ├── dto/         # 응답 Wrapper
│   └── util/        # 유틸리티
│
├── config/          # 설정
│   ├── SecurityConfig.java
│   ├── SwaggerConfig.java
│   └── WebConfig.java
│
└── domain/          # 기능
    └── user/        # 사용자 기능
        ├── controller/  # API 엔드포인트
        ├── service/     # 비즈니스 로직
        ├── repository/  # 데이터 접근 계층
        ├── entity/      # 엔티티 클래스
        └── dto/         # 데이터 전송 객체
```
