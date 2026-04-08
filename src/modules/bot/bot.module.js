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
    sessionManager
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
      "Привет. Отправьте текст или фото, затем выберите действие.",
      createMainKeyboard()
    );
  });

  bot.command("menu", async (ctx) => {
    await ctx.reply("Выберите действие:", createMainKeyboard());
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

