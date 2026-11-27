FROM node:24-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY index.js ./
COPY stats.js ./
COPY respects.js ./
COPY list.js ./

CMD ["node", "index.js"]