# ============================================================
# Multi-stage build for Spring Boot Application
# ============================================================

# ============================================================
# Stage 1: Development (개발 서버 - Volume Mount 활용)
# ============================================================
FROM gradle:8.14.3-jdk21 AS development

WORKDIR /app

COPY build.gradle settings.gradle gradlew gradlew.bat ./
COPY gradle ./gradle

# 의존성만 미리 다운 (캐시 최적화)
RUN ./gradlew dependencies --no-daemon || return 0

# 소스 복사
COPY src ./src

# 실행 포트 오픈
EXPOSE 8081

# gradlew 실행권한 부여
RUN chmod +x ./gradlew

# 환경변수 설정 (optional, devtools)
ENV SPRING_DEVTOOLS_RESTART_ENABLED=true
ENV SPRING_DEVTOOLS_LIVERELOAD_ENABLED=true

# 어플리케이션 실행
CMD ["./gradlew", "bootRun", "--continuous", "--no-daemon"]

# ============================================================
# Stage 2: Build (프로덕션 빌드)
# ============================================================
FROM gradle:8.14.3-jdk21 AS build

WORKDIR /app

COPY build.gradle settings.gradle gradlew gradlew.bat ./
COPY gradle ./gradle

# 의존성 다운로드 (캐싱 최적화)
RUN ./gradlew dependencies --no-daemon || return 0

COPY src ./src

# 빌드 실행 (테스트 제외)
RUN ./gradlew bootJar -x test --no-daemon
# ============================================================
# Stage 3: Production (프로덕션 런타임)
# ============================================================
FROM eclipse-temurin:21-jre-jammy AS production

WORKDIR /app

# 빌드된 JAR 파일 복사
COPY --from=build /app/build/libs/*.jar app.jar

# 애플리케이션 실행 (포트는 환경변수로 설정됨)
ENTRYPOINT ["java", "-jar", "app.jar"]
