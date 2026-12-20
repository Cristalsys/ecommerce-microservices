
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

ARG DATABASE_URL=postgresql://admin:secret@postgres:5432/ecommerce?schema=public

RUN npx prisma generate

ARG APP_NAME

ENV APP_NAME=${APP_NAME}

RUN npx nest build ${APP_NAME}

CMD ["sh", "-c", "node dist/apps/${APP_NAME}/apps/${APP_NAME}/src/main.js"]
