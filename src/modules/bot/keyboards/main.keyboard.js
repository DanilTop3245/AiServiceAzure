const { Markup } = require("telegraf");

const BOT_ACTIONS = {
  VOICE: "action:voice",
  TRANSLATE: "action:translate",
  TRANSLATE_SEARCH: "action:translate_search",
  SEARCH: "action:search",
  WORD: "action:word"
};

const DEFAULT_TRANSLATE_CODES = ["uk", "en", "pl", "de", "fr", "es"];

function createMainKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("\u041E\u0437\u0432\u0443\u0447\u0438\u0442\u044C", BOT_ACTIONS.VOICE)],
    [Markup.button.callback("\u041F\u0435\u0440\u0435\u0432\u0435\u0441\u0442\u0438", BOT_ACTIONS.TRANSLATE)],
    [Markup.button.callback("\u041F\u043E\u0438\u0441\u043A", BOT_ACTIONS.SEARCH)],
    [Markup.button.callback("\u0421\u043E\u0437\u0434\u0430\u0442\u044C Word", BOT_ACTIONS.WORD)]
  ]);
}

function createTranslateLanguageKeyboard(languages = [], options = {}) {
  const includeSearch = options.includeSearch !== false;
  const source = Array.isArray(languages) && languages.length ? languages : DEFAULT_TRANSLATE_CODES.map((code) => ({ code }));
  const rows = [];

  for (let i = 0; i < source.length; i += 2) {
    const pair = source.slice(i, i + 2).map((language) => {
      const code = String(language.code || "").trim().toLowerCase();
      if (!code) {
        return null;
      }

      const labelBase = language.name || language.nativeName || language.englishName || code;
      const label = `${labelBase} (${code})`;
      return Markup.button.callback(label, `lang:${code}`);
    }).filter(Boolean);

    if (pair.length) {
      rows.push(pair);
    }
  }

  if (includeSearch) {
    rows.push([Markup.button.callback("\u041F\u043E\u0438\u0441\u043A \u044F\u0437\u044B\u043A\u0430", BOT_ACTIONS.TRANSLATE_SEARCH)]);
  }

  return Markup.inlineKeyboard(rows);
}

module.exports = {
  BOT_ACTIONS,
  createMainKeyboard,
  createTranslateLanguageKeyboard
};
