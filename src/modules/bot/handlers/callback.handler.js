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

  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}...`;
}

function createReplyOptions() {
  return {
    ...createMainKeyboard(),
    disable_web_page_preview: true
  };
}

function formatSearchResults(searchResponse) {
  const headerLines = [
    "\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u0442\u0435\u043A\u0441\u0442\u0443",
    `\u041F\u0440\u043E\u0432\u0430\u0439\u0434\u0435\u0440: ${searchResponse.providerLabel}`
  ];

  if (searchResponse.query) {
    headerLines.push(`\u0417\u0430\u043F\u0440\u043E\u0441: ${trimText(searchResponse.query, 180)}`);
  }

  if (searchResponse.warning) {
    headerLines.push(`\u041F\u0440\u0438\u043C\u0435\u0447\u0430\u043D\u0438\u0435: ${trimText(searchResponse.warning, 240)}`);
  }

  if (!searchResponse.results.length) {
    return [...headerLines, "", searchResponse.message || "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E."].join("\n");
  }

  let message = `${headerLines.join("\n")}\n\n`;

  for (const [index, item] of searchResponse.results.entries()) {
    const resultLines = [
      `${index + 1}. ${item.title}`,
      trimText(item.snippet, 320)
    ];

    if (item.url) {
      resultLines.push(`\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A: ${item.url}`);
    }

    const block = resultLines.join("\n");
    const separator = index === 0 ? "" : "\n\n";
    const candidate = `${message}${separator}${block}`;

    if (candidate.length > TELEGRAM_MESSAGE_LIMIT) {
      const remaining = searchResponse.results.length - index;
      return `${message}\n\n... \u0438 \u0435\u0449\u0451 ${remaining} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442(\u043E\u0432).`;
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
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043E\u0437\u0432\u0443\u0447\u0438\u0432\u0430\u043D\u0438\u044F");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          await ctx.answerCbQuery("\u0413\u043E\u0442\u043E\u0432\u043B\u044E \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0435...");
          const voiceBuffer = await speech.textToVoice(workingText, session.language);
          await ctx.replyWithVoice({
            source: voiceBuffer,
            filename: "speech.ogg"
          });
          return;
        }

        if (callbackData === BOT_ACTIONS.TRANSLATE) {
          if (!baseText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0430");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          const quickLanguages = await translator.getQuickPickLanguages();
          sessionManager.update(userId, {
            pendingAction: null
          });

          await ctx.answerCbQuery();
          await ctx.reply(
            "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u044F\u0437\u044B\u043A \u0438\u043B\u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u00AB\u041F\u043E\u0438\u0441\u043A \u044F\u0437\u044B\u043A\u0430\u00BB:",
            createTranslateLanguageKeyboard(quickLanguages)
          );
          return;
        }

        if (callbackData === BOT_ACTIONS.TRANSLATE_SEARCH) {
          sessionManager.update(userId, {
            pendingAction: "translate_language_search"
          });
          await ctx.answerCbQuery();
          await ctx.reply(
            "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043A\u043E\u0434 \u0438\u043B\u0438 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u044F\u0437\u044B\u043A\u0430 (\u043F\u0440\u0438\u043C\u0435\u0440: en, polish, \u0443\u043A\u0440\u0430\u0438\u043D\u0441\u043A\u0438\u0439)."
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

          const languageInfo = (await translator.searchLanguages(targetLanguage, 1))[0];
          const languageLabel = languageInfo?.nativeName || languageInfo?.name || targetLanguage;

          sessionManager.update(userId, {
            language: targetLanguage,
            lastTranslatedText: translated,
            lastSearch: null,
            pendingAction: null
          });

          await ctx.reply(
            `\u041F\u0435\u0440\u0435\u0432\u043E\u0434 (${languageLabel}, ${targetLanguage}):\n\n${translated}`,
            createMainKeyboard()
          );
          return;
        }

        if (callbackData === BOT_ACTIONS.SEARCH) {
          if (!workingText) {
            await ctx.answerCbQuery("\u041D\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430 \u0434\u043B\u044F \u043F\u043E\u0438\u0441\u043A\u0430");
            await ctx.reply("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u0444\u043E\u0442\u043E \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C.");
            return;
          }

          await ctx.answerCbQuery("\u0418\u0449\u0443...");
          const searchResponse = await search.searchText(workingText);
          sessionManager.update(userId, {
            lastSearch: searchResponse,
            pendingAction: null
          });

          await ctx.reply(formatSearchResults(searchResponse), createReplyOptions());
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
            title: "\u041E\u0442\u0447\u0451\u0442 \u043F\u043E \u0442\u0435\u043A\u0441\u0442\u0443 \u0438 \u043F\u043E\u0438\u0441\u043A\u0443",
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
        await ctx.answerCbQuery("\u041E\u0448\u0438\u0431\u043A\u0430");
        await ctx.reply("\u041F\u0440\u043E\u0438\u0437\u043E\u0448\u043B\u0430 \u043E\u0448\u0438\u0431\u043A\u0430 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u0437\u0430\u043F\u0440\u043E\u0441\u0430.");
      }
    }
  };
}

module.exports = { createCallbackHandler };