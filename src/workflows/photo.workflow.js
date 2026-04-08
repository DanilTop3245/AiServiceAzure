const axios = require("axios");
const { createMainKeyboard } = require("../modules/bot/keyboards/main.keyboard");

async function handlePhotoWorkflow({ ctx, vision, sessionManager }) {
  const userId = String(ctx.from.id);
  const photos = ctx.message.photo || [];
  const highestQualityPhoto = photos[photos.length - 1];

  if (!highestQualityPhoto) {
    await ctx.reply("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0444\u043E\u0442\u043E. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0435\u0449\u0435 \u0440\u0430\u0437.");
    return;
  }

  const fileLink = await ctx.telegram.getFileLink(highestQualityPhoto.file_id);
  const imageResponse = await axios.get(fileLink.toString(), {
    responseType: "arraybuffer"
  });

  const extractedText = await vision.extractTextFromImage({
    imageBuffer: Buffer.from(imageResponse.data),
    contentType: imageResponse.headers["content-type"] || "application/octet-stream",
    imageUrl: fileLink.toString()
  });

  sessionManager.update(userId, {
    lastText: extractedText,
    lastTranslatedText: "",
    lastSearch: null
  });

  const preview = extractedText ? extractedText.slice(0, 1200) : "(\u043F\u0443\u0441\u0442\u043E)";
  await ctx.reply(`\u0422\u0435\u043A\u0441\u0442 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D:\n\n${preview}`, createMainKeyboard());
}

module.exports = { handlePhotoWorkflow };
