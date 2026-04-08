const { createBotModule } = require("../modules/bot/bot.module");
const { createVisionModule } = require("../modules/vision/vision.module");
const { createSpeechModule } = require("../modules/speech/speech.module");
const { createTranslatorModule } = require("../modules/translator/translator.module");
const { createSearchModule } = require("../modules/search/search.module");
const { createWordModule } = require("../modules/documents/word.module");
const { logger } = require("../core/logger");

function createApp() {
  const vision = createVisionModule();
  const speech = createSpeechModule();
  const translator = createTranslatorModule();
  const search = createSearchModule();
  const word = createWordModule();

  const bot = createBotModule({
    vision,
    speech,
    translator,
    search,
    word
  });

  return {
    async start() {
      await bot.launch();
      logger.info("App started");
    },
    async stop(signal) {
      await bot.stop(signal);
      logger.info(`App stopped (${signal})`);
    }
  };
}

module.exports = { createApp };

