# syntax=docker/dockerfile:1

# Stage 1: Build Inertia/React/Tailwind frontend assets
FROM node:22-alpine AS frontend
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public
RUN npm run build

# Stage 2: Build Go binary with persistent module cache
FROM golang:1.27-alpine AS backend
WORKDIR /app

COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download

COPY . .
COPY --from=frontend /app/public/build ./public/build

RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/app .

# Stage 3: Minimal runtime image
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S appgroup \
    && adduser -S appuser -G appgroup

WORKDIR /app

COPY --from=backend /out/app ./app
COPY --from=frontend /app/public ./public

RUN mkdir -p storage/app/public storage/app/private storage/framework storage/logs \
    && chown -R appuser:appgroup /app

USER appuser

EXPOSE 8000

CMD ["sh", "-c", "./app migrate --force && ./app serve --host=127.0.0.1 --port=8000"]
