# Refit 운영 서버 배포 가이드

Docker Compose를 사용한 **운영 환경(Production)** 배포 가이드입니다.

---

## 📋 사전 준비

- EC2 인스턴스 (Ubuntu 22.04 권장)
- Docker 및 Docker Compose 설치
- 도메인 설정 (선택)
- SSL 인증서 (선택)

---

## 🚀 1. 서버 초기 설정

### 1-1. Docker 설치

```bash
# Docker 설치
sudo apt update
sudo apt install -y docker.io docker-compose

# Docker 권한 설정
sudo usermod -aG docker $USER
newgrp docker
```

### 1-2. 프로젝트 클론

```bash
cd ~
git clone <repository-url> S14P11B206
cd S14P11B206
```

### 1-3. 환경 변수 파일 설정

**⚠️ 중요: 운영 환경 비밀키는 반드시 변경하세요!**

```bash
# Backend 환경 변수
vi backend/env/.env.prod
```

```env
SPRING_PROFILES_ACTIVE=prod
DB_URL=jdbc:mysql://mysql:3306/re_fit?serverTimezone=UTC&useUnicode=true&characterEncoding=UTF-8
DB_USERNAME=refit
DB_PASSWORD=CHANGE_ME_STRONG_PASSWORD

REDIS_HOST=redis
REDIS_PORT=6379

JWT_SECRET=CHANGE_ME_TO_STRONG_RANDOM_SECRET_WITH_32+_CHARS
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_KEY
```

```bash
# MySQL 환경 변수
vi infra/env/.env.prod
```

```env
MYSQL_DATABASE=re_fit
MYSQL_USER=refit
MYSQL_PASSWORD=CHANGE_ME_STRONG_PASSWORD
MYSQL_ROOT_PASSWORD=CHANGE_ME_STRONG_ROOT_PASSWORD
```

---

## 🐳 2. 배포 실행

### 2-1. 최초 배포

```bash
cd infra
docker-compose -f docker-compose.prod.yml up -d --build
```

### 2-2. 재배포 (코드 변경 시)

```bash
cd ~/S14P11B206

# Git Pull
git pull origin main

# 재배포
cd infra
docker-compose -f docker-compose.prod.yml up -d --build
```

### 2-3. 재배포 (환경 변수만 변경 시)

```bash
cd infra
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

### 2-4. 완전 재배포 (컨테이너/이미지 모두 삭제)

```bash
cd infra
docker-compose -f docker-compose.prod.yml down --rmi all
docker-compose -f docker-compose.prod.yml up -d --build
```

---

## 📊 3. 모니터링 및 관리

### 3-1. 로그 확인

```bash
# 전체 로그
docker-compose -f docker-compose.prod.yml logs -f

# Backend 로그만
docker-compose -f docker-compose.prod.yml logs -f backend

# 최근 100줄만
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
```

### 3-2. 컨테이너 상태 확인

```bash
docker-compose -f docker-compose.prod.yml ps
```

### 3-3. 개별 서비스 재시작

```bash
# Backend만 재시작
docker-compose -f docker-compose.prod.yml restart backend

# 전체 재시작
docker-compose -f docker-compose.prod.yml restart
```

### 3-4. 디스크 공간 확인

```bash
# Docker 디스크 사용량
docker system df

# 사용하지 않는 리소스 정리
docker system prune -a
```

---

## 💾 4. 데이터베이스 백업

### 4-1. MySQL 백업

```bash
# 백업
docker exec refit-mysql mysqldump -u root -p re_fit > backup_$(date +%Y%m%d_%H%M%S).sql

# 복원
docker exec -i refit-mysql mysql -u root -p re_fit < backup_20260128_120000.sql
```

### 4-2. 자동 백업 스크립트 (cron)

```bash
# 백업 스크립트 생성
vi ~/backup_mysql.sh
```

```bash
#!/bin/bash
BACKUP_DIR=~/mysql_backups
mkdir -p $BACKUP_DIR
docker exec refit-mysql mysqldump -u root -prefit_root_password re_fit > $BACKUP_DIR/backup_$(date +%Y%m%d_%H%M%S).sql

# 7일 이상 된 백업 삭제
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
```

```bash
# 실행 권한 부여
chmod +x ~/backup_mysql.sh

# 매일 새벽 3시 백업 (cron 등록)
crontab -e
```

```
0 3 * * * /home/ubuntu/backup_mysql.sh
```

---

## 🔒 5. 보안 설정 (선택)

### 5-1. 방화벽 설정

```bash
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS (SSL 사용 시)
sudo ufw enable
```

### 5-2. SSL 인증서 (Let's Encrypt)

```bash
# Certbot 설치
sudo apt install certbot python3-certbot-nginx

# 인증서 발급
sudo certbot --nginx -d yourdomain.com
```

---

## 🔧 문제 해결

### 서비스가 시작되지 않을 때

```bash
# 로그 확인
docker-compose -f docker-compose.prod.yml logs backend

# 컨테이너 상세 정보
docker inspect refit-backend
```

### 메모리 부족

```bash
# 메모리 사용량 확인
free -h

# Docker 메모리 제한 설정 (docker-compose.prod.yml)
```

```yaml
backend:
  deploy:
    resources:
      limits:
        memory: 1G
      reservations:
        memory: 512M
```

---

## 📁 환경 변수 파일 위치

- **Backend**: `backend/env/.env.prod`
- **AI**: `ai/.env`
- **Infra (MySQL)**: `infra/env/.env.prod`
