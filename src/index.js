const { loadEnv } = require("./config/loadEnv");
const { validateEnv } = require("./config/validateEnv");
const { createApp } = require("./app/createApp");
const { logger } = require("./core/logger");

loadEnv();
validateEnv();

const app = createApp();

app.start().catch((error) => {
  logger.error("Application failed to start", error);
  process.exit(1);
});

process.on("SIGINT", async () => {
  await app.stop("SIGINT");
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await app.stop("SIGTERM");
  process.exit(0);
});

