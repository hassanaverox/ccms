# Averox Courtflow - Production Dockerfile
FROM node:20-bookworm-slim AS builder

WORKDIR /app

# Install dependencies (including devDependencies for build)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# --- Production stage ---
FROM node:20-bookworm-slim

WORKDIR /app

# Install production dependencies only
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy built output and config from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/shared ./shared
COPY --from=builder /app/drizzle.config.ts ./
COPY --from=builder /app/tsconfig.json ./

# Install drizzle-kit and tsx for running migrations at startup
RUN npm install drizzle-kit tsx

# Entrypoint waits for DB, runs migrations, then starts the app
# Normalize line endings (CRLF -> LF) so script works when cloned on Windows
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh

ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["node", "dist/index.cjs"]
