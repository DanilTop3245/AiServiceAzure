const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

function loadEnv() {
  const rootDir = path.resolve(__dirname, "..", "..");
  const envDir = path.join(rootDir, "env");
  const nodeEnv = process.env.NODE_ENV || "development";

  const baseFiles = [
    ".env.shared",
    ".env.bot",
    ".env.vision",
    ".env.speech",
    ".env.search",
    ".env.devops",
    `.env.${nodeEnv}`
  ];

  const localOverrides = [
    ".env.shared.local",
    ".env.bot.local",
    ".env.vision.local",
    ".env.speech.local",
    ".env.search.local",
    ".env.devops.local",
    `.env.${nodeEnv}.local`
  ];

  for (const fileName of baseFiles) {
    const fullPath = path.join(envDir, fileName);
    if (fs.existsSync(fullPath)) {
      dotenv.config({ path: fullPath, override: false });
    }
  }

  for (const fileName of localOverrides) {
    const fullPath = path.join(envDir, fileName);
    if (fs.existsSync(fullPath)) {
      dotenv.config({ path: fullPath, override: true });
    }
  }
}

module.exports = { loadEnv };

