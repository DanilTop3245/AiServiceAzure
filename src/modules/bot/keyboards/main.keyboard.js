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
    [Markup.button.callback("Озвучить", BOT_ACTIONS.VOICE)],
    [Markup.button.callback("Перевести", BOT_ACTIONS.TRANSLATE)],
    [Markup.button.callback("Поиск", BOT_ACTIONS.SEARCH)],
    [Markup.button.callback("Создать Word", BOT_ACTIONS.WORD)]
  ]);
}

function createTranslateLanguageKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("Українська", TRANSLATE_LANG_ACTIONS.UK),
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

