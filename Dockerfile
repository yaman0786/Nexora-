FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY index.html ajanlar.html sozluk.html ./
COPY assets ./assets
COPY styles ./styles
COPY scripts ./scripts
COPY server ./server
COPY db ./db
COPY docs ./docs

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4175

RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 4175

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4175/api/health || exit 1

CMD ["node", "server/index.mjs"]
