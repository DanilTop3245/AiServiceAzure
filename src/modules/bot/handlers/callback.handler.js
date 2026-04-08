const {
  BOT_ACTIONS,
  createMainKeyboard,
  createTranslateLanguageKeyboard
} = require("../keyboards/main.keyboard");
const { logger } = require("../../../core/logger");

function formatSearchResults(results) {
  if (!results.length) {
    return "Ничего не найдено.";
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
            await ctx.answerCbQuery("Нет текста для озвучивания");
            await ctx.reply("Сначала отправьте текст или фото с текстом.");
            return;
          }

          await ctx.answerCbQuery("Генерирую аудио...");
          const audioBuffer = await speech.textToSpeech(workingText, session.language);
          await ctx.replyWithAudio({
            source: audioBuffer,
            filename: "speech.mp3"
          });
          return;
        }

        if (callbackData === BOT_ACTIONS.TRANSLATE) {
          if (!baseText) {
            await ctx.answerCbQuery("Нет текста для перевода");
            await ctx.reply("Сначала отправьте текст или фото с текстом.");
            return;
          }

          await ctx.answerCbQuery();
          await ctx.reply(
            "Выберите язык перевода:",
            createTranslateLanguageKeyboard()
          );
          return;
        }

        if (callbackData.startsWith("lang:")) {
          if (!baseText) {
            await ctx.answerCbQuery("Нет текста для перевода");
            await ctx.reply("Сначала отправьте текст или фото с текстом.");
            return;
          }

          const targetLanguage = callbackData.split(":")[1];
          await ctx.answerCbQuery("Перевожу...");
          const translated = await translator.translateText(baseText, targetLanguage);
          sessionManager.update(userId, {
            language: targetLanguage,
            lastTranslatedText: translated
          });

          await ctx.reply(`Перевод (${targetLanguage}):\n\n${translated}`, createMainKeyboard());
          return;
        }

        if (callbackData === BOT_ACTIONS.SEARCH) {
          if (!workingText) {
            await ctx.answerCbQuery("Нет текста для поиска");
            await ctx.reply("Сначала отправьте текст или фото с текстом.");
            return;
          }

          await ctx.answerCbQuery("Ищу...");
          const results = await search.searchText(workingText);
          await ctx.reply(formatSearchResults(results), createMainKeyboard());
          return;
        }

        if (callbackData === BOT_ACTIONS.WORD) {
          if (!workingText) {
            await ctx.answerCbQuery("Нет текста для Word");
            await ctx.reply("Сначала отправьте текст или фото с текстом.");
            return;
          }

          await ctx.answerCbQuery("Создаю документ...");
          const fileBuffer = await word.generateDocx({
            title: "Результат обработки",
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
        await ctx.answerCbQuery("Ошибка");
        await ctx.reply("Произошла ошибка во время обработки запроса.");
      }
    }
  };
}

module.exports = { createCallbackHandler };

