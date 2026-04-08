const {
  BOT_ACTIONS,
  createMainKeyboard,
  createTranslateLanguageKeyboard
} = require("../keyboards/main.keyboard");
const { logger } = require("../../../core/logger");

const TELEGRAM_MESSAGE_LIMIT = 4000;

function trimText(value, maxLength) {
  if (!value || value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function createReplyOptions() {
  return {
    ...createMainKeyboard(),
    disable_web_page_preview: true
  };
}

function formatSearchResults(searchResponse) {
  const headerLines = [
    "Поиск по тексту",
    `Провайдер: ${searchResponse.providerLabel}`
  ];

  if (searchResponse.query) {
    headerLines.push(`Запрос: ${trimText(searchResponse.query, 180)}`);
  }

  if (searchResponse.warning) {
    headerLines.push(`Примечание: ${trimText(searchResponse.warning, 240)}`);
  }

  if (!searchResponse.results.length) {
    return [...headerLines, "", searchResponse.message || "Ничего не найдено."].join("\n");
  }

  let message = `${headerLines.join("\n")}\n\n`;

  for (const [index, item] of searchResponse.results.entries()) {
    const resultLines = [
      `${index + 1}. ${item.title}`,
      trimText(item.snippet, 320)
    ];

    if (item.url) {
      resultLines.push(`Источник: ${item.url}`);
    }

    const block = resultLines.join("\n");
    const separator = index === 0 ? "" : "\n\n";
    const candidate = `${message}${separator}${block}`;

    if (candidate.length > TELEGRAM_MESSAGE_LIMIT) {
      const remaining = searchResponse.results.length - index;
      return `${message}\n\n... и ещё ${remaining} результат(ов).`;
    }

    message = candidate;
  }

  return message;
}

function buildDocumentFilename() {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("");
  const time = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0")
  ].join("");

  return `search-report-${stamp}-${time}.docx`;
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
            lastTranslatedText: translated,
            lastSearch: null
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
          const searchResponse = await search.searchText(workingText);
          sessionManager.update(userId, {
            lastSearch: searchResponse
          });

          await ctx.reply(formatSearchResults(searchResponse), createReplyOptions());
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
            title: "Отчёт по тексту и поиску",
            originalText: baseText,
            translatedText: session.lastTranslatedText,
            workingText,
            language: session.language,
            search: session.lastSearch
          });

          await ctx.replyWithDocument({
            source: fileBuffer,
            filename: buildDocumentFilename()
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
