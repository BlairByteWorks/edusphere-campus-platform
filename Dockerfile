FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY client ./client
COPY server ./server

ENV NODE_ENV=production
ENV PORT=8000
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -qO- http://localhost:8000/api/health >/dev/null || exit 1

CMD ["node", "server/index.js"]
