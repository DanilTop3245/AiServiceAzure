const {
  createMainKeyboard,
  createTranslateLanguageKeyboard
} = require("../keyboards/main.keyboard");

function createMessageHandler({ sessionManager, translator }) {
  async function handleLanguageSearch(ctx, userId, query) {
    const matches = await translator.searchLanguages(query, 8);
    if (!matches.length) {
      await ctx.reply(
        "\u042F\u0437\u044B\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043A\u043E\u0434 (en, de, pl) \u0438\u043B\u0438 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u044F\u0437\u044B\u043A\u0430."
      );
      return;
    }

    sessionManager.update(userId, {
      pendingAction: null
    });

    await ctx.reply(
      "\u041D\u0430\u0439\u0434\u0435\u043D\u043D\u044B\u0435 \u044F\u0437\u044B\u043A\u0438. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043D\u0443\u0436\u043D\u044B\u0439:",
      createTranslateLanguageKeyboard(matches)
    );
  }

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
      const session = sessionManager.getOrCreate(userId);

      if (session.pendingAction === "translate_language_search") {
        await handleLanguageSearch(ctx, userId, text);
        return;
      }

      sessionManager.update(userId, {
        lastText: text,
        lastTranslatedText: "",
        lastSearch: null,
        pendingAction: null
      });

      await ctx.reply(
        "\u0422\u0435\u043A\u0441\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435:",
        createMainKeyboard()
      );
    }
  };
}

module.exports = { createMessageHandler };