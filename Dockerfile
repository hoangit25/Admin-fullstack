# Giai đoạn 1: Build React + Vite
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package.json trước để tận dụng Docker cache khi cài thư viện
COPY package*.json ./
RUN npm ci

# Copy toàn bộ source code
COPY . .

# Nhận biến môi trường lúc build (mặc định trỏ về /api/v1 qua Nginx gateway)
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Giai đoạn 2: Serve static files bằng Nginx
FROM nginx:1.27-alpine

# Xóa config mặc định của Nginx và chép file nginx.conf của admin vào
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Chép thư mục build từ giai đoạn 1 sang
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]