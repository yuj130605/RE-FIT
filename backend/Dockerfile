# ============================================================
# Multi-stage build for Spring Boot Application
# ============================================================

# Stage 1: Build
FROM gradle:8.14.3-jdk21 AS build

WORKDIR /app

# Gradle Wrapper 파일 복사
COPY gradlew .
COPY gradle gradle
COPY settings.gradle .
COPY build.gradle .

# 의존성 다운로드 (캐싱 최적화)
RUN ./gradlew dependencies --no-daemon || true

# 소스 코드 복사
COPY src src
COPY env env

# 빌드 실행 (테스트 제외)
RUN ./gradlew clean build -x test --no-daemon

# Stage 2: Runtime
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

# 빌드된 JAR 파일 복사
COPY --from=build /app/build/libs/*.jar app.jar
COPY --from=build /app/env env

# 애플리케이션 실행 (포트는 환경변수로 설정됨)
ENTRYPOINT ["java", "-jar", "app.jar"]
