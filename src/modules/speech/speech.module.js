const sdk = require("microsoft-cognitiveservices-speech-sdk");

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

      // Create speech config
      const speechConfig = sdk.SpeechConfig.fromSubscription(key, region);
      speechConfig.speechSynthesisVoiceName = voice;
      speechConfig.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio16Khz128KBitRateMonoMp3;

      // Create synthesizer
      const synthesizer = new sdk.SpeechSynthesizer(speechConfig);

      return new Promise((resolve, reject) => {
        synthesizer.speakTextAsync(text, (result) => {
          if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
            resolve(Buffer.from(result.audioData));
          } else {
            reject(new Error(`Speech synthesis failed: ${result.errorDetails}`));
          }
          synthesizer.close();
        }, (error) => {
          reject(error);
          synthesizer.close();
        });
      });
    }
  };
}

module.exports = { createSpeechModule };

module.exports = { createSpeechModule };
