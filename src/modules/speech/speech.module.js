const axios = require("axios");

function createSpeechModule() {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  const defaultVoice = process.env.AZURE_SPEECH_VOICE || "uk-UA-PolinaNeural";

  return {
    async textToSpeech(text, language = "uk") {
      if (!key || !region) {
        throw new Error("Speech is not configured.");
      }

      const localeByLang = {
        uk: "uk-UA",
        en: "en-US",
        pl: "pl-PL"
      };
      const voiceByLang = {
        uk: process.env.AZURE_SPEECH_VOICE_UK || "uk-UA-PolinaNeural",
        en: process.env.AZURE_SPEECH_VOICE_EN || "en-US-JennyNeural",
        pl: process.env.AZURE_SPEECH_VOICE_PL || "pl-PL-ZofiaNeural"
      };

      const locale = localeByLang[language] || "uk-UA";
      const voice = voiceByLang[language] || defaultVoice;
      const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;

      const ssml = `
        <speak version='1.0' xml:lang='${locale}'>
          <voice name='${voice}'>${escapeXml(text)}</voice>
        </speak>
      `.trim();

      const response = await axios.post(endpoint, ssml, {
        responseType: "arraybuffer",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-16khz-128kbitrate-mono-mp3",
          "User-Agent": "AiServiceAzureBot"
        }
      });

      return Buffer.from(response.data);
    }
  };
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

module.exports = { createSpeechModule };
