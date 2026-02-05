#!/bin/bash

if ! [ -x "$(command -v docker-compose)" ]; then
  echo 'Error: docker-compose is not installed.' >&2
  exit 1
fi

domains=(i14b206.p.ssafy.io)
rsa_key_size=4096
data_path="./certbot"
email="your-email@example.com" # Input your email here
staging=0 # Set to 1 if you're testing your setup to avoid hitting request limits

# [추가] 기존 컨테이너 및 고아 컨테이너 강력 정리 (KeyError 원천 봉쇄)
echo "### Cleaning up old containers and orphans ..."
docker-compose --env-file ./env/.env.prod -f docker-compose.common.yml down --remove-orphans
docker rm -f nginx-proxy refit-mysql refit-redis certbot 2>/dev/null || true
echo

# [추가] Nginx 필수 설정 파일 동적 생성 (Blue/Green 감지)
mkdir -p ./nginx

IS_GREEN=$(docker ps --format "{{.Names}}" | grep -q "backend-green" && echo "true" || echo "false")

if [ "$IS_GREEN" == "true" ]; then
    echo "Detected Green environment running..."
    cat > ./nginx/service-url.inc <<EOF
set \$backend_url "backend-green:8084";
set \$frontend_url "frontend-green:8085";
set \$ai_url "ai-green:8086";
EOF
else
    echo "Detected Blue environment (or none) running..."
    cat > ./nginx/service-url.inc <<EOF
set \$backend_url "backend-blue:8081";
set \$frontend_url "frontend-blue:8083";
set \$ai_url "ai-blue:8082";
EOF
fi

echo "### Created service-url.inc based on current environment"

if [ -d "$data_path" ]; then
  read -p "Existing data found for $domains. Continue and replace existing certificate? (y/N) " decision
  if [ "$decision" != "Y" ] && [ "$decision" != "y" ]; then
    exit
  fi
fi


if [ ! -e "$data_path/conf/options-ssl-nginx.conf" ] || [ ! -e "$data_path/conf/ssl-dhparams.pem" ]; then
  echo "### Downloading recommended TLS parameters ..."
  mkdir -p "$data_path/conf"
  curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf > "$data_path/conf/options-ssl-nginx.conf"
  curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem > "$data_path/conf/ssl-dhparams.pem"
  echo
fi

echo "### Creating dummy certificate for $domains ..."
path="/etc/letsencrypt/live/$domains"
mkdir -p "$data_path/conf/live/$domains"
docker-compose --env-file ./env/.env.prod -f docker-compose.common.yml run --rm --entrypoint "\
  openssl req -x509 -nodes -newkey rsa:$rsa_key_size -days 1\
    -keyout '$path/privkey.pem' \
    -out '$path/fullchain.pem' \
    -subj '/CN=localhost'" certbot
echo


echo "### Starting nginx ..."
docker-compose --env-file ./env/.env.prod -f docker-compose.common.yml up --force-recreate -d nginx
echo

echo "### Deleting dummy certificate for $domains ..."
docker-compose --env-file ./env/.env.prod -f docker-compose.common.yml run --rm --entrypoint "\
  rm -Rf /etc/letsencrypt/live/$domains && \
  rm -Rf /etc/letsencrypt/archive/$domains && \
  rm -Rf /etc/letsencrypt/renewal/$domains.conf" certbot
echo


echo "### Requesting Let's Encrypt certificate for $domains ..."
#Join $domains to -d args
domain_args=""
for domain in "${domains[@]}"; do
  domain_args="$domain_args -d $domain"
done

# Select appropriate email arg
case "$email" in
  "") email_arg="--register-unsafely-without-email" ;;
  *) email_arg="-m $email" ;;
esac

# Enable staging mode if needed
if [ $staging != "0" ]; then staging_arg="--staging"; fi

docker-compose --env-file ./env/.env.prod -f docker-compose.common.yml run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    $staging_arg \
    $email_arg \
    $domain_args \
    --rsa-key-size $rsa_key_size \
    --agree-tos \
    --force-renewal" certbot
echo

echo "### Reloading nginx ..."
docker-compose --env-file ./env/.env.prod -f docker-compose.common.yml exec nginx nginx -s reload

echo "### Fix permissions for CI/CD ..."
# 도커 가 생성한 파일(root 소유)을 현재 사용자 소유로 변경하여 GitLab CI에서 삭제/수정 가능하게 함
sudo chown -R $USER:$USER ./certbot ./nginx 2>/dev/null || true

echo "### Done!"
