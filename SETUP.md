# Refit 프로젝트 환경 설정 가이드

## 📋 프로젝트 개요
- **프로젝트명**: Refit
- **설명**: SSAFY Team Project
- **빌드 도구**: Gradle
- **Java 버전**: 21
- **Spring Boot 버전**: 3.5.9

## 🛠️ 기술 스택

### Backend
- **Java 21** (JetBrains Runtime 또는 다른 JDK 21 배포판)
- **Spring Boot 3.5.9**
- **Spring Data JPA** (Hibernate)
- **Spring Security**
- **Spring Web (REST API)**

### Database
- **MySQL 8.x** (운영 & 로컬)
- **H2 Database** (테스트용 인메모리 DB)
- **Redis** (캐시/세션 - optional)

### 라이브러리
- **Lombok** - 보일러플레이트 코드 자동 생성
- **Springdoc OpenAPI 2.7.0** - Swagger UI 문서 자동화
- **JWT (jjwt 0.11.5)** - 인증/인가 토큰
- **Spring Mail** - 이메일 발송

## 🚀 로컬 실행 방법 (IntelliJ 상단 실행 버튼)

### 1. 전제 조건
- **JDK 21** 설치 (JetBrains Runtime 또는 Oracle/Azul JDK)
- **MySQL 설치** (로컬 3307 포트 또는 3306 포트)
- **IntelliJ IDEA** (Ultimate 또는 Community Edition)

### 2. MySQL 로컬 설정
로컬에서 Docker 없이 실행하려면 MySQL이 필요합니다.

```sql
-- MySQL 데이터베이스 생성
CREATE DATABASE refit CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 사용자 및 권한 설정
CREATE USER 'ssafy'@'localhost' IDENTIFIED BY 'ssafy';
GRANT ALL PRIVILEGES ON refit.* TO 'ssafy'@'localhost';
FLUSH PRIVILEGES;
```

### 3. 프로젝트 열기
1. IntelliJ에서 `C:\Users\SSAFY\Downloads\refit` 폴더를 프로젝트로 열기
2. `web` 모듈을 Spring Boot 프로젝트로 인식

### 4. Run/Debug Configuration 설정
1. **Run** → **Edit Configurations** 선택
2. **+** 버튼 → **Spring Boot** 선택
3. 아래와 같이 설정:
   - **Name**: `Refit Web Server`
   - **Module**: `refit.web.main`
   - **Main class**: `com.ssafy.refit.RefitApplication`
   - **Active profiles**: `local`
   - **Working directory**: `$MODULE_WORKING_DIR$` 또는 `C:\Users\SSAFY\Downloads\refit\web`
   - **Environment variables** (선택사항):
     ```
     DB_URL=jdbc:mysql://127.0.0.1:3306/refit?serverTimezone=UTC&useUnicode=true&characterEncoding=UTF-8
     DB_USERNAME=ssafy
     DB_PASSWORD=ssafy
     ```

### 5. 실행
- IntelliJ 상단의 **▶ (Run)** 버튼 클릭
- 서버가 `http://localhost:8081`에서 실행됩니다.

## 🔧 환경별 설정

### Local 환경 (`application-local.yaml`)
```yaml
# 서버 포트
server.port: 8081

# MySQL 설정 (Redis 제외)
datasource:
  url: jdbc:mysql://127.0.0.1:3307/refit
  username: ssafy
  password: ssafy

# JPA 설정
hibernate.ddl-auto: update  # 테이블 자동 생성/업데이트
show-sql: true              # SQL 쿼리 로그 출력

# Redis는 비활성화됨 (RefitApplication에서 exclude 처리)
```

**참고**: Redis는 현재 `@SpringBootApplication`에서 자동 설정이 제외되어 있어 없어도 실행 가능합니다.

### Production 환경
Docker Compose로 실행 (별도 가이드 참조)

## 📦 주요 의존성 설명

| 라이브러리 | 버전 | 용도 |
|----------|------|------|
| `spring-boot-starter-data-jpa` | 3.5.9 | ORM(Hibernate) 및 데이터베이스 접근 계층 |
| `spring-boot-starter-data-redis` | 3.5.9 | Redis 연동 (현재 비활성화) |
| `spring-boot-starter-mail` | 3.5.9 | 이메일 발송 기능 (SMTP) |
| `spring-boot-starter-security` | 3.5.9 | 인증/인가 및 보안 설정 |
| `spring-boot-starter-web` | 3.5.9 | REST API 및 웹 애플리케이션 |
| `mysql-connector-j` | (런타임) | MySQL JDBC 드라이버 |
| `h2` | (런타임) | 인메모리 테스트 데이터베이스 |
| `lombok` | (compileOnly) | @Getter, @Builder 등 코드 자동 생성 |
| `springdoc-openapi-starter-webmvc-ui` | 2.7.0 | Swagger UI 자동 문서화 |
| `jjwt-api` | 0.11.5 | JWT 토큰 API |
| `jjwt-impl` | 0.11.5 | JWT 토큰 구현체 (런타임) |
| `jjwt-jackson` | 0.11.5 | JWT JSON 처리 (런타임) |
| `spring-boot-starter-test` | 3.5.9 | JUnit, Mockito, Spring Test 포함 |
| `spring-security-test` | (관리됨) | Spring Security 테스트 지원 |

### Gradle 플러그인
| 플러그인 | 버전 |
|---------|------|
| `org.springframework.boot` | 3.5.9 |
| `io.spring.dependency-management` | 1.1.7 |

## 🔍 주요 엔드포인트

### Swagger UI
- **URL**: http://localhost:8081/swagger-ui.html
- API 문서 및 테스트 가능

### API Docs (JSON)
- **URL**: http://localhost:8081/v3/api-docs

### Health Check
- **URL**: http://localhost:8081/

## ⚙️ 보안 설정

현재 `SecurityConfig`는 개발 편의를 위해 **모든 요청을 허용**하도록 설정되어 있습니다:
- CSRF 비활성화
- 폼 로그인 비활성화
- HTTP Basic 인증 비활성화
- 모든 엔드포인트 접근 허용

**주의**: 운영 환경에서는 적절한 인증/인가 설정이 필요합니다.

## 🐛 트러블슈팅

### 1. "JDK Path 없음" 오류
**해결 방법**:
- IntelliJ: **File** → **Project Structure** → **Project**
- **SDK**: JDK 21 선택 (없으면 **Add SDK** → **Download JDK** → JetBrains Runtime 21 선택)

### 2. "MySQL 연결 실패"
**해결 방법**:
- MySQL 서버가 실행 중인지 확인
- 포트 확인 (`application-local.yaml`의 3307 또는 3306)
- 데이터베이스 `refit`가 생성되어 있는지 확인

### 3. "Redis 연결 실패"
**해결 방법**:
- `RefitApplication.java`에서 이미 Redis 자동 설정이 제외되어 있어 Redis 없이 실행 가능
- Redis가 필요한 경우 Docker로 실행:
  ```powershell
  docker run -d -p 6379:6379 redis:latest
  ```

### 4. Gradle 빌드 실패
**해결 방법**:
```powershell
cd C:\Users\SSAFY\Downloads\refit\web
.\gradlew clean build
```

## 📁 프로젝트 구조

```
refit/
├── web/                          # Spring Boot 웹 애플리케이션
│   ├── src/main/java/
│   │   └── com/ssafy/refit/
│   │       ├── RefitApplication.java    # 메인 애플리케이션
│   │       └── config/
│   │           └── SecurityConfig.java  # 보안 설정
│   ├── src/main/resources/
│   │   ├── application.yaml             # 공통 설정
│   │   ├── application-local.yaml       # 로컬 환경 설정
│   │   └── application-prod.yaml        # 운영 환경 설정
│   └── build.gradle                     # Gradle 빌드 스크립트
├── docker-compose.yml            # 운영 환경 Docker 설정
├── docker-compose.dev.yml        # 개발 환경 Docker 설정
└── nginx/                        # Nginx 리버스 프록시 설정
```
