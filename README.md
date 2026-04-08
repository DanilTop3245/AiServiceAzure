# AiServiceAzure (Node.js)

Стартовый каркас Telegram-бота с модулями:
- OCR (Azure Vision / Document Intelligence)
- Speech (озвучка)
- Translator (перевод)
- Search
- Word (.docx) генерация

## Структура проекта

```text
AiServiceAzure/
  docs/
    TEAM_MAP.md
  env/
    .env.shared.example
    .env.bot.example
    .env.vision.example
    .env.speech.example
    .env.search.example
    .env.devops.example
    README.md
  scripts/
    init-env.js
  src/
    index.js
    app/
      createApp.js
    config/
      loadEnv.js
      validateEnv.js
    core/
      logger.js
    workflows/
      photo.workflow.js
    modules/
      bot/
        bot.module.js
        handlers/
          message.handler.js
          photo.handler.js
          callback.handler.js
        keyboards/
          main.keyboard.js
        sessions/
          session.manager.js
      vision/
        vision.module.js
      speech/
        speech.module.js
      translator/
        translator.module.js
      search/
        search.module.js
      documents/
        word.module.js
```

## Быстрый запуск

1. Установить зависимости:
   - `npm install`
2. Создать env-файлы из шаблонов:
   - `npm run env:init`
3. Заполнить файлы в папке `env/` своими ключами.
4. Запустить:
   - `npm run dev`

## Распределение ответственности

Подробная карта ролей: `docs/TEAM_MAP.md`

