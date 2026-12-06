FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev
COPY server.js mail-klient.js ./
COPY public ./public
# bez roota, port nad 1024 (audit 2. 12.); Coolify mapuje 127.0.0.1:8257 -> 8080, ven jen přes CF tunel
ENV PORT=8080
USER node
EXPOSE 8080
CMD ["node", "server.js"]
