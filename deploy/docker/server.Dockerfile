ARG GOLANG_IMAGE=
FROM node:22-alpine AS admin-builder

# Same as web.Dockerfile: avoid Corepack pnpm download (TLS flakiness). Optional:
#   docker build --build-arg NPM_REGISTRY=https://registry.npmmirror.com ...
ARG NPM_REGISTRY=https://registry.npmjs.org
ARG PNPM_VERSION=10.33.0
ARG NODE_MAX_OLD_SPACE_SIZE=1536
ENV NPM_CONFIG_REGISTRY=${NPM_REGISTRY} \
    NODE_OPTIONS=--max-old-space-size=${NODE_MAX_OLD_SPACE_SIZE}

WORKDIR /app

RUN npm install -g pnpm@${PNPM_VERSION}

COPY admin/package.json admin/pnpm-lock.yaml admin/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

COPY admin/. ./
COPY shared /shared

ARG VITE_APP_BASE=/admin/
ARG VITE_APP_NAME=Grtblog Admin
ARG VITE_APP_TITLE=管理后台
ARG VITE_WATERMARK_CONTENT=
ARG VITE_API_BASE_URL=/api/v2

ENV VITE_APP_BASE=${VITE_APP_BASE} \
    VITE_APP_NAME=${VITE_APP_NAME} \
    VITE_APP_TITLE=${VITE_APP_TITLE} \
    VITE_WATERMARK_CONTENT=${VITE_WATERMARK_CONTENT} \
    VITE_API_BASE_URL=${VITE_API_BASE_URL}

# The package-level build script runs type-check and Vite in parallel. Keep
# them sequential in image builds to reduce peak memory usage.
RUN pnpm type-check && pnpm build-only

FROM ${GOLANG_IMAGE:-golang:1.25-alpine} AS builder

WORKDIR /src/server

# Make the Go stage depend on the completed Admin stage. Without this edge,
# BuildKit runs both compilers concurrently even when Compose builds one image.
COPY --from=admin-builder /app/dist /out/admin

RUN apk add --no-cache ca-certificates git

ARG GOOSE_VERSION=v3.26.0
RUN GOPROXY=https://goproxy.cn,direct GOBIN=/out go install github.com/pressly/goose/v3/cmd/goose@${GOOSE_VERSION}

COPY server/go.mod server/go.sum ./
RUN GOPROXY=https://goproxy.cn,direct go mod download

COPY server/. .

ARG APP_VERSION=dev
ARG BUILD_COMMIT=unknown
ARG GO_BUILD_PARALLELISM=2

RUN GOPROXY=https://goproxy.cn,direct CGO_ENABLED=0 GOOS=linux \
  GOMAXPROCS=${GO_BUILD_PARALLELISM} \
  go build -p=${GO_BUILD_PARALLELISM} -trimpath -ldflags="-s -w \
  -X github.com/grtsinry43/grtblog-v2/server/internal/buildinfo.BuildVersion=${APP_VERSION} \
  -X github.com/grtsinry43/grtblog-v2/server/internal/buildinfo.BuildCommit=${BUILD_COMMIT}" \
  -o /out/grtblog-server ./cmd/api

FROM alpine:3.21 AS runtime

RUN apk add --no-cache ca-certificates tzdata su-exec \
  && addgroup -g 10001 -S app \
  && adduser -u 10001 -S app -G app

WORKDIR /app

COPY --from=builder /out/grtblog-server /app/grtblog-server
COPY --from=builder /out/goose /usr/local/bin/goose
COPY --from=builder /src/server/docs /app/docs
COPY --from=builder /src/server/migrations /app/migrations
COPY --from=builder /out/admin /app/admin
COPY deploy/docker/server-entrypoint.sh /usr/local/bin/server-entrypoint.sh

RUN sed -i 's/\r$//' /usr/local/bin/server-entrypoint.sh \
  && mkdir -p /app/storage/html /app/storage/uploads /app/storage/geoip \
  && chown -R app:app /app \
  && chmod +x /usr/local/bin/server-entrypoint.sh

EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/server-entrypoint.sh"]
