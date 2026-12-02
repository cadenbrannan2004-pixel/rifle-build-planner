# Dev:   docker compose up dev   (Vite on http://localhost:5173, live reload)
#        After changing dependencies: docker compose up dev --build -V   (-V refreshes the container's node_modules)
# Prod:  docker compose up web   (built site on http://localhost:8080)
# Production hosting is still Cloudflare Pages; this image is for local checks and portability.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS dev
# The repo is bind-mounted at /app by compose.yaml.
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM deps AS build
COPY . .
RUN npm run build

FROM nginx:1.29-alpine AS web
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
