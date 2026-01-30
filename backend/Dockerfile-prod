# ============================================================
# Multi-stage build for Spring Boot Application
# ============================================================

# ============================================================
# Stage 1: Development (개발 서버 - Volume Mount 활용)
# ============================================================
FROM gradle:8.14.3-jdk21 AS development

WORKDIR /app

# Gradle Wrapper 및 빌드 파일만 복사 (의존성 캐싱)
COPY gradlew .
COPY gradle gradle
COPY settings.gradle .
COPY build.gradle .

# 의존성 다운로드 (캐싱 최적화)
RUN --mount=type=cache,target=/home/gradle/.gradle \
    ./gradlew --no-daemon dependencies || true

# 소스 코드는 Volume Mount로 연결될 예정
# COPY src src (주석 처리 - docker-compose에서 volume으로 마운트)

# 개발 모드 실행 (bootRun)
CMD ["./gradlew", "bootRun", "--no-daemon"]

# ============================================================
# Stage 2: Build (프로덕션 빌드)
# ============================================================
FROM gradle:8.14.3-jdk21 AS build

WORKDIR /app

# Gradle Wrapper 파일 복사
COPY gradlew .
COPY gradle gradle
COPY settings.gradle .
COPY build.gradle .

# 의존성 다운로드 (캐싱 최적화)
RUN --mount=type=cache,target=/home/gradle/.gradle \
    ./gradlew --no-daemon dependencies || true

# 소스 코드 복사
COPY src src

# 빌드 실행 (테스트 제외)
RUN --mount=type=cache,target=/home/gradle/.gradle \
    ./gradlew --no-daemon bootJar -x test

# ============================================================
# Stage 3: Production (프로덕션 런타임)
# ============================================================
FROM eclipse-temurin:21-jre-jammy AS production

WORKDIR /app

# 빌드된 JAR 파일 복사
COPY --from=build /app/build/libs/*.jar app.jar

# 애플리케이션 실행 (포트는 환경변수로 설정됨)
ENTRYPOINT ["java", "-jar", "app.jar"]
