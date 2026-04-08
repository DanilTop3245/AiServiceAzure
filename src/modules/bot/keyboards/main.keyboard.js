const { Markup } = require("telegraf");

const BOT_ACTIONS = {
  VOICE: "action:voice",
  TRANSLATE: "action:translate",
  SEARCH: "action:search",
  WORD: "action:word"
};

const TRANSLATE_LANG_ACTIONS = {
  UK: "lang:uk",
  EN: "lang:en",
  PL: "lang:pl"
};

function createMainKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("\u041E\u0437\u0432\u0443\u0447\u0438\u0442\u044C", BOT_ACTIONS.VOICE)],
    [Markup.button.callback("\u041F\u0435\u0440\u0435\u0432\u0435\u0441\u0442\u0438", BOT_ACTIONS.TRANSLATE)],
    [Markup.button.callback("\u041F\u043E\u0438\u0441\u043A", BOT_ACTIONS.SEARCH)],
    [Markup.button.callback("\u0421\u043E\u0437\u0434\u0430\u0442\u044C Word", BOT_ACTIONS.WORD)]
  ]);
}

function createTranslateLanguageKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("\u0423\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0430", TRANSLATE_LANG_ACTIONS.UK),
      Markup.button.callback("English", TRANSLATE_LANG_ACTIONS.EN),
      Markup.button.callback("Polski", TRANSLATE_LANG_ACTIONS.PL)
    ]
  ]);
}

module.exports = {
  BOT_ACTIONS,
  TRANSLATE_LANG_ACTIONS,
  createMainKeyboard,
  createTranslateLanguageKeyboard
};
