# Runs DunyaTalk as one always-on Node server on any container host.
FROM node:24-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
# Accounts and chat history live here; mount a volume on this path to keep them.
ENV PORT=7860 DATA_DIR=/app/data
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 7860
CMD ["node", "server.mjs", "--prod"]
