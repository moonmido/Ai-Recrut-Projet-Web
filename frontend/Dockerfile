# syntax=docker/dockerfile:1
# Frontend (TanStack Start SSR via `vite preview` on the built server bundle).
# Build context is ./frontend (see docker-compose.yml). The runtime needs
# node_modules + dist + sources because `vite preview` loads the Vite config
# and serves the SSR bundle from dist/server.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY --from=build /app/vite.config.ts /app/tsconfig.json ./
# `vite preview` writes a temp config bundle under node_modules/.vite-temp —
# the unprivileged user must own /app for that.
RUN chown -R node:node /app
EXPOSE 3000
USER node
CMD ["npm", "run", "start"]
