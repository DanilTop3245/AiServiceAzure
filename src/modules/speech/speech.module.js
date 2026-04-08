const axios = require("axios");

const DEFAULT_TIMEOUT_MS = 25000;
const MAX_TTS_TEXT_LENGTH = 3500;

function limitText(value) {
  const text = String(value || "").trim();
  if (text.length <= MAX_TTS_TEXT_LENGTH) {
    return text;
  }

  return text.slice(0, MAX_TTS_TEXT_LENGTH);
}

function createSpeechModule() {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  const defaultVoice = process.env.AZURE_SPEECH_VOICE || "uk-UA-PolinaNeural";

  async function synthesize(text, language, outputFormat) {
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
        <voice name='${voice}'>${escapeXml(limitText(text))}</voice>
      </speak>
    `.trim();

    const response = await axios.post(endpoint, ssml, {
      responseType: "arraybuffer",
      timeout: DEFAULT_TIMEOUT_MS,
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": outputFormat,
        "User-Agent": "AiServiceAzureBot"
      }
    });

    return Buffer.from(response.data);
  }

  return {
    async textToVoice(text, language = "uk") {
      return synthesize(text, language, "ogg-24khz-16bit-mono-opus");
    },
    async textToSpeech(text, language = "uk") {
      return synthesize(text, language, "audio-16khz-128kbitrate-mono-mp3");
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