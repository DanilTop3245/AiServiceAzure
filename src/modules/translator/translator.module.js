const axios = require("axios");

const FALLBACK_LANGUAGES = [
  { code: "uk", name: "Ukrainian", nativeName: "Українська" },
  { code: "en", name: "English", nativeName: "English" },
  { code: "pl", name: "Polish", nativeName: "Polski" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "es", name: "Spanish", nativeName: "Español" }
];

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function normalizeEndpoint(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function normalizeToken(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function toLanguageList(payload) {
  const map = payload?.translation || {};
  return Object.entries(map)
    .map(([code, value]) => ({
      code,
      name: value?.name || code,
      nativeName: value?.nativeName || value?.name || code
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function createTranslatorModule() {
  const key = process.env.AZURE_TRANSLATOR_KEY;
  const region = process.env.AZURE_TRANSLATOR_REGION;
  const endpoint = normalizeEndpoint(process.env.AZURE_TRANSLATOR_ENDPOINT || "https://api.cognitive.microsofttranslator.com");
  const defaultTo = process.env.AZURE_TRANSLATOR_DEFAULT_TO || "en";
  const uiLanguage = process.env.AZURE_TRANSLATOR_UI_LANGUAGE || "ru";

  let cache = {
    expiresAt: 0,
    languages: FALLBACK_LANGUAGES
  };

  async function requestWithFallback(paths, requestFactory) {
    let lastError = null;

    for (const path of paths) {
      try {
        return await requestFactory(`${endpoint}${path}`);
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError || new Error("Translator request failed.");
  }

  async function fetchLanguages() {
    const response = await requestWithFallback(
      ["/languages", "/translator/text/v3.0/languages"],
      (url) =>
        axios.get(url, {
          params: {
            "api-version": "3.0",
            scope: "translation",
            "accept-language": uiLanguage
          },
          timeout: 15000
        })
    );

    const languages = toLanguageList(response.data);
    return languages.length ? languages : FALLBACK_LANGUAGES;
  }

  async function getSupportedLanguages() {
    if (Date.now() < cache.expiresAt && cache.languages.length) {
      return cache.languages;
    }

    try {
      const languages = await fetchLanguages();
      cache = {
        languages,
        expiresAt: Date.now() + CACHE_TTL_MS
      };
      return languages;
    } catch {
      cache = {
        languages: FALLBACK_LANGUAGES,
        expiresAt: Date.now() + 5 * 60 * 1000
      };
      return FALLBACK_LANGUAGES;
    }
  }

  async function searchLanguages(query, limit = 8) {
    const token = normalizeToken(query);
    const languages = await getSupportedLanguages();

    if (!token) {
      return languages.slice(0, limit);
    }

    const ranked = languages
      .map((language) => {
        const code = normalizeToken(language.code);
        const name = normalizeToken(language.name);
        const nativeName = normalizeToken(language.nativeName);

        let score = 0;
        if (code === token) score += 120;
        if (code.startsWith(token)) score += 70;
        if (name.startsWith(token)) score += 60;
        if (nativeName.startsWith(token)) score += 60;
        if (name.includes(token)) score += 40;
        if (nativeName.includes(token)) score += 40;

        return {
          ...language,
          score
        };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map(({ score, ...language }) => language);

    return ranked;
  }

  async function getQuickPickLanguages() {
    const configured = String(process.env.AZURE_TRANSLATOR_POPULAR || "uk,en,pl,de,fr,es")
      .split(",")
      .map((item) => normalizeToken(item))
      .filter(Boolean);

    const languages = await getSupportedLanguages();
    const map = new Map(languages.map((language) => [normalizeToken(language.code), language]));

    const quick = configured
      .map((code) => map.get(code))
      .filter(Boolean);

    return quick.length ? quick : FALLBACK_LANGUAGES;
  }

  return {
    async translateText(text, to = defaultTo) {
      if (!key || !region) {
        return `[${to}] ${text}`;
      }

      const targetLanguage = normalizeToken(to) || defaultTo;
      const response = await requestWithFallback(
        ["/translate", "/translator/text/v3.0/translate"],
        (url) =>
          axios.post(
            url,
            [{ text }],
            {
              params: {
                "api-version": "3.0",
                to: targetLanguage
              },
              headers: {
                "Ocp-Apim-Subscription-Key": key,
                "Ocp-Apim-Subscription-Region": region,
                "Content-Type": "application/json"
              },
              timeout: 20000
            }
          )
      );

      const translated = response.data?.[0]?.translations?.[0]?.text;
      return translated || text;
    },
    getSupportedLanguages,
    searchLanguages,
    getQuickPickLanguages
  };
}

module.exports = { createTranslatorModule };
