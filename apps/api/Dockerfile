# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# API image. Build context: the repository root.
# The entrypoint applies the migrations (`prisma migrate deploy`), then starts the API.
ARG NODE_IMAGE=node:24.24.0-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f

FROM ${NODE_IMAGE} AS build
ENV NX_DAEMON=false NX_NO_CLOUD=true LEFTHOOK=0
WORKDIR /repo
RUN corepack enable
# Dependencies first: this layer is reused as long as the lockfile does not change.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
# --prefer-offline: the supply-chain check of pnpm needs registry metadata that `pnpm fetch` does not keep.
RUN pnpm install --prefer-offline --frozen-lockfile
RUN pnpm exec nx build api
# Only the production dependencies of the API and of its libs.
RUN pnpm --filter @repo/api deploy --legacy --prod /out

FROM ${NODE_IMAGE} AS runtime
# The Prisma schema engine, used by `prisma migrate deploy`, needs OpenSSL.
RUN apk add --no-cache openssl
ENV NODE_ENV=production TZ=Etc/UTC
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
ENTRYPOINT ["./entrypoint.sh"]
