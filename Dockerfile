# --- 1단계: 빌드 ---
FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Vite는 빌드할 때 이 값들을 파일에 넣으므로 실행할 때는 바꿀 수 없다
ARG VITE_API_BASE_URL
ARG VITE_APP_KAKAO_KEY
RUN npm run build

# --- 2단계: 정적 파일 제공 ---
# nginx 설정은 백엔드 저장소의 deploy/nginx에 있다
FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
