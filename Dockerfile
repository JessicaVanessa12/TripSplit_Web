FROM node:22-alpine AS build

WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/server/dist ./dist
COPY --from=build /app/client /app/client
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
