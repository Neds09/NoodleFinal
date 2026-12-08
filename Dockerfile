# Visos sistemos konteineris: sukompiliuojama naudotojo sąsaja (frontend) ir serveris (backend),
# o paleistas serveris pateikia ir API (/api), ir sąsają (http://localhost:3000).

# 1. Naudotojo sąsajos kompiliavimas
FROM node:20-alpine AS sasaja
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Serverio kompiliavimas
FROM node:20-alpine AS serveris
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

# 3. Paleidimas
FROM node:20-alpine
WORKDIR /app/backend
ENV NODE_ENV=production
COPY --from=serveris /app/backend/node_modules ./node_modules
COPY --from=serveris /app/backend/dist ./dist
COPY --from=serveris /app/backend/assets ./assets
COPY --from=serveris /app/backend/package.json ./
COPY --from=sasaja /app/frontend/dist /app/frontend/dist
EXPOSE 3000
CMD ["node", "dist/main.js"]
