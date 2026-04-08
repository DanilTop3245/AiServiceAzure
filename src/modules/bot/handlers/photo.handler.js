const { handlePhotoWorkflow } = require("../../../workflows/photo.workflow");
const { logger } = require("../../../core/logger");

function createPhotoHandler({ vision, sessionManager }) {
  return {
    async handle(ctx) {
      try {
        await handlePhotoWorkflow({ ctx, vision, sessionManager });
      } catch (error) {
        logger.error("Photo handling failed", error);
        await ctx.reply("Ошибка при OCR. Проверьте настройки Azure Vision и попробуйте снова.");
      }
    }
  };
}

module.exports = { createPhotoHandler };

