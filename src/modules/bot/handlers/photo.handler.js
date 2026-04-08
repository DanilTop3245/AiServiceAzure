const { handlePhotoWorkflow } = require("../../../workflows/photo.workflow");
const { logger } = require("../../../core/logger");

function createPhotoHandler({ vision, sessionManager }) {
  return {
    async handle(ctx) {
      try {
        await handlePhotoWorkflow({ ctx, vision, sessionManager });
      } catch (error) {
        logger.error("Photo handling failed", error);
        await ctx.reply("\u041E\u0448\u0438\u0431\u043A\u0430 \u043F\u0440\u0438 OCR. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 Azure Vision \u0438 \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0441\u043D\u043E\u0432\u0430.");
      }
    }
  };
}

module.exports = { createPhotoHandler };
