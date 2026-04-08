const { createMainKeyboard } = require("../keyboards/main.keyboard");

function createMessageHandler({ sessionManager }) {
  return {
    async handle(ctx) {
      if (!ctx.message || !ctx.message.text) {
        return;
      }

      const text = ctx.message.text.trim();
      if (!text || text.startsWith("/")) {
        return;
      }

      const userId = String(ctx.from.id);
      sessionManager.update(userId, {
        lastText: text,
        lastTranslatedText: "",
        lastSearch: null
      });

      await ctx.reply(
        "Текст сохранён. Выберите действие:",
        createMainKeyboard()
      );
    }
  };
}

module.exports = { createMessageHandler };

