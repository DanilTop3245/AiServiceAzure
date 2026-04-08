const { logger } = require("../core/logger");

function validateEnv() {
  const required = ["TELEGRAM_BOT_TOKEN"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. ` +
        "Run `npm run env:init` and configure files in env/."
    );
  }

  if (!process.env.AZURE_VISION_ENDPOINT || !process.env.AZURE_VISION_KEY) {
    logger.warn("Vision module is not configured yet (AZURE_VISION_ENDPOINT / AZURE_VISION_KEY).");
  }

  if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION) {
    logger.warn("Speech module is not configured yet (AZURE_SPEECH_KEY / AZURE_SPEECH_REGION).");
  }

  if (!process.env.AZURE_TRANSLATOR_KEY || !process.env.AZURE_TRANSLATOR_REGION) {
    logger.warn("Translator module is not configured yet (AZURE_TRANSLATOR_KEY / AZURE_TRANSLATOR_REGION).");
  }

  if (!process.env.AZURE_SEARCH_ENDPOINT || !process.env.AZURE_SEARCH_KEY || !process.env.AZURE_SEARCH_INDEX) {
    logger.warn("Search module is not configured yet (AZURE_SEARCH_ENDPOINT / AZURE_SEARCH_KEY / AZURE_SEARCH_INDEX).");
  }
}

module.exports = { validateEnv };

