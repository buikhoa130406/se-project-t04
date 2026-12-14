FROM node:24-bookworm-slim AS workspace
WORKDIR /app
COPY package.json package-lock.json ./
COPY src/api/package.json src/api/package.json
COPY src/web/package.json src/web/package.json

FROM workspace AS web-build
RUN npm ci
COPY src/web/ src/web/
RUN npm run build

FROM workspace AS api
ENV NODE_ENV=production
RUN npm ci --omit=dev --workspace @courtconnect/api --include-workspace-root=false
COPY src/api/ src/api/
USER node
EXPOSE 3001
CMD ["node", "src/api/src/server.js"]

FROM nginx:1.28-alpine AS web
COPY deploy/nginx/courtconnect.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /app/src/web/dist/ /usr/share/nginx/html/
