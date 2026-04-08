const { logger } = require("../core/logger");

function validateEnv() {
  const required = ["TELEGRAM_BOT_TOKEN"];
  const missing = required.filter((key) => !process.env[key]);
  const searchProvider = String(process.env.SEARCH_PROVIDER || "auto").trim().toLowerCase();
  const hasAzureSearch =
    Boolean(process.env.AZURE_SEARCH_ENDPOINT) &&
    Boolean(process.env.AZURE_SEARCH_KEY);
  const hasAzureSearchIndex = Boolean(process.env.AZURE_SEARCH_INDEX);
  const hasBingSearch = Boolean(process.env.BING_SEARCH_KEY);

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

  if (searchProvider === "azure" && !hasAzureSearch) {
    logger.warn("Search module expects Azure AI Search, but AZURE_SEARCH_ENDPOINT / AZURE_SEARCH_KEY are incomplete.");
    return;
  }

  if (searchProvider === "azure" && hasAzureSearch && !hasAzureSearchIndex) {
    logger.warn("AZURE_SEARCH_INDEX is not set. The app will try to detect the first available index automatically.");
  }

  if (searchProvider === "bing" && !hasBingSearch) {
    logger.warn("Search module expects Bing Search, but BING_SEARCH_KEY is missing.");
    return;
  }

  if (!hasAzureSearch && !hasBingSearch) {
    logger.warn(
      "Search module is not configured yet. Provide Azure AI Search (AZURE_SEARCH_ENDPOINT / AZURE_SEARCH_KEY / AZURE_SEARCH_INDEX) or Bing Search (BING_SEARCH_KEY)."
    );
  }
}

module.exports = { validateEnv };

