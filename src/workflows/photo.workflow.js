const { createMainKeyboard } = require("../modules/bot/keyboards/main.keyboard");

async function handlePhotoWorkflow({ ctx, vision, sessionManager }) {
  const userId = String(ctx.from.id);
  const photos = ctx.message.photo || [];
  const highestQualityPhoto = photos[photos.length - 1];

  if (!highestQualityPhoto) {
    await ctx.reply("Не удалось получить фото. Попробуйте отправить изображение ещё раз.");
    return;
  }

  const fileLink = await ctx.telegram.getFileLink(highestQualityPhoto.file_id);
  const extractedText = await vision.extractTextFromImage(fileLink.toString());

  sessionManager.update(userId, { lastText: extractedText });

  const preview = extractedText ? extractedText.slice(0, 1200) : "(пусто)";
  await ctx.reply(`Текст распознан:\n\n${preview}`, createMainKeyboard());
}

module.exports = { handlePhotoWorkflow };

