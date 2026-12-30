FROM node:22-alpine
WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node server/package.json server/
COPY --chown=node:node web/package.json web/
RUN npm ci

COPY --chown=node:node . .
RUN npm run build -w server && mkdir server/.local
