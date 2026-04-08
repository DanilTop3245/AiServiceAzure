const {
  BOT_ACTIONS,
  createMainKeyboard,
  createTranslateLanguageKeyboard
} = require("../keyboards/main.keyboard");
const { logger } = require("../../../core/logger");

function formatSearchResults(results) {
  if (!results.length) {
    return "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E.";
  }

  return results
    .map((item, index) => `${index + 1}. ${item.title}\n${item.snippet}`)
    .join("\n\n");
}

function getWorkingText(session) {
  return session.lastTranslatedText || session.lastText || "";
}

function createCallbackHandler({
  sessionManager,
  speech,
  translator,
  search,
  word
}) {
  return {
    async handle(ctx) {
      const callbackData = ctx.callbackQuery?.data;
      if (!callbackData) {
        return;
      }

      const userId = String(ctx.from.id);
      const session = sessionManager.getOrCreate(userId);
      const baseText = session.lastText;
      const workingText = getWorkingText(session);

      try {
        if (callbackData === BOT_ACTIONS.VOICE) {
          if (!workingText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043E\u0437\u0432\u0443\u0447\u0438\u0432\u0430\u043D\u0438\u044F");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          await ctx.answerCbQuery("\u0413\u0435\u043D\u0435\u0440\u0438\u0440\u0443\u044E \u0430\u0443\u0434\u0438\u043E...");
          const audioBuffer = await speech.textToSpeech(workingText, session.language);
          await ctx.replyWithAudio({
            source: audioBuffer,
            filename: "speech.mp3"
          });
          return;
        }

        if (callbackData === BOT_ACTIONS.TRANSLATE) {
          if (!baseText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0430");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          await ctx.answerCbQuery();
          await ctx.reply(
            "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u044F\u0437\u044B\u043A \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0430:",
            createTranslateLanguageKeyboard()
          );
          return;
        }

        if (callbackData.startsWith("lang:")) {
          if (!baseText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0430");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          const targetLanguage = callbackData.split(":")[1];
          await ctx.answerCbQuery("\u041F\u0435\u0440\u0435\u0432\u043E\u0436\u0443...");
          const translated = await translator.translateText(baseText, targetLanguage);
          sessionManager.update(userId, {
            language: targetLanguage,
            lastTranslatedText: translated
          });

          await ctx.reply(`\u041F\u0435\u0440\u0435\u0432\u043E\u0434 (${targetLanguage}):\n\n${translated}`, createMainKeyboard());
          return;
        }

        if (callbackData === BOT_ACTIONS.SEARCH) {
          if (!workingText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043F\u043E\u0438\u0441\u043A\u0430");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          await ctx.answerCbQuery("\u0418\u0449\u0443...");
          const results = await search.searchText(workingText);
          await ctx.reply(formatSearchResults(results), createMainKeyboard());
          return;
        }

        if (callbackData === BOT_ACTIONS.WORD) {
          if (!workingText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F Word");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          await ctx.answerCbQuery("\u0421\u043E\u0437\u0434\u0430\u044E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442...");
          const fileBuffer = await word.generateDocx({
            title: "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438",
            text: workingText
          });
          await ctx.replyWithDocument({
            source: fileBuffer,
            filename: "result.docx"
          });
          return;
        }

        await ctx.answerCbQuery();
      } catch (error) {
        logger.error("Callback handling failed", error);
        await ctx.answerCbQuery("\u041E\u0448\u0438\u0431\u043A\u0430");
        await ctx.reply("\u041F\u0440\u043E\u0438\u0437\u043E\u0448\u043B\u0430 \u043E\u0448\u0438\u0431\u043A\u0430 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u0437\u0430\u043F\u0440\u043E\u0441\u0430.");
      }
    }
  };
}

module.exports = { createCallbackHandler };
