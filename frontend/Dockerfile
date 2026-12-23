# 多階段建置：第一階段用 Node 建置 Angular，最後只把靜態檔案交給 nginx 提供
FROM node:22-alpine AS build
WORKDIR /app

# 先只複製套件清單：程式碼改了但套件沒變時，npm ci 這一層可以直接用快取
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build

FROM nginx:1.28-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
