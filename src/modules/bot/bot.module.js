const { Telegraf } = require("telegraf");
const { logger } = require("../../core/logger");
const { SessionManager } = require("./sessions/session.manager");
const { createMainKeyboard } = require("./keyboards/main.keyboard");
const { createPhotoHandler } = require("./handlers/photo.handler");
const { createMessageHandler } = require("./handlers/message.handler");
const { createCallbackHandler } = require("./handlers/callback.handler");

function createBotModule({ vision, speech, translator, search, word }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const bot = new Telegraf(token);
  const sessionManager = new SessionManager();

  const photoHandler = createPhotoHandler({
    vision,
    sessionManager
  });
  const messageHandler = createMessageHandler({
    sessionManager,
    translator
  });
  const callbackHandler = createCallbackHandler({
    sessionManager,
    speech,
    translator,
    search,
    word
  });

  bot.start(async (ctx) => {
    await ctx.reply(
      "\u041F\u0440\u0438\u0432\u0435\u0442. \u041E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E, \u0437\u0430\u0442\u0435\u043C \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435.",
      createMainKeyboard()
    );
  });

  bot.command("menu", async (ctx) => {
    await ctx.reply("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435:", createMainKeyboard());
  });

  bot.on("photo", (ctx) => photoHandler.handle(ctx));
  bot.on("text", (ctx) => messageHandler.handle(ctx));
  bot.on("callback_query", (ctx) => callbackHandler.handle(ctx));

  return {
    async launch() {
      await bot.launch();
      logger.info("Telegram bot launched");
    },
    async stop(signal) {
      bot.stop(signal);
      logger.info("Telegram bot stopped");
    }
  };
}

module.exports = { createBotModule };
