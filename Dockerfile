# TailGuard — zero-dependency Node server.
# Hugging Face Spaces (Docker SDK) routes traffic to app_port 7860
# (see README.md frontmatter); the server reads PORT, so pin it here.
# COINGECKO_API_KEY must be supplied as a Space secret at runtime —
# never bake it into the image.
FROM node:20-alpine

ENV NODE_ENV=production \
    PORT=7860

WORKDIR /app

# No dependencies to install (package.json has none); copy the app only.
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public

# Hugging Face Spaces runs containers as UID 1000; the node user matches.
USER node

EXPOSE 7860

CMD ["node", "server.js"]
