const axios = require("axios");

function createTranslatorModule() {
  const key = process.env.AZURE_TRANSLATOR_KEY;
  const region = process.env.AZURE_TRANSLATOR_REGION;
  const endpoint = process.env.AZURE_TRANSLATOR_ENDPOINT || "https://api.cognitive.microsofttranslator.com";

  return {
    async translateText(text, to = "en") {
      if (!key || !region) {
        return `[${to}] ${text}`;
      }

      const url = `${endpoint}/translate?api-version=3.0&to=${encodeURIComponent(to)}`;
      const response = await axios.post(
        url,
        [{ text }],
        {
          headers: {
            "Ocp-Apim-Subscription-Key": key,
            "Ocp-Apim-Subscription-Region": region,
            "Content-Type": "application/json"
          }
        }
      );

      const translated = response.data?.[0]?.translations?.[0]?.text;
      return translated || text;
    }
  };
}

module.exports = { createTranslatorModule };

