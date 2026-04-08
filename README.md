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

## Search + Word

- По кнопке `Поиск` бот выполняет текстовый поиск по текущему тексту пользователя.
- В режиме `SEARCH_PROVIDER=auto` сначала используется Azure AI Search, а если индекс недоступен или пуст, бот переключается на Bing Search.
- Пользователь получает провайдера поиска, сам запрос, сниппеты и ссылки на найденные источники.
- По кнопке `Создать Word` формируется `.docx`-отчёт с оформленным титулом, исходным текстом, переводом и последними результатами поиска.
- Для первичного наполнения Azure AI Search можно выполнить `npm run search:bootstrap`.

### Переменные окружения поиска

- `SEARCH_PROVIDER=auto|azure|bing`
- `AZURE_SEARCH_ENDPOINT`, `AZURE_SEARCH_KEY`, `AZURE_SEARCH_INDEX` (опционально, можно авто-определять)
- `AZURE_SEARCH_TOP`, `AZURE_SEARCH_FIELDS`, `AZURE_SEARCH_QUERY_LANGUAGE`, `AZURE_SEARCH_SEMANTIC_CONFIGURATION`
- `BING_SEARCH_KEY`, `BING_SEARCH_ENDPOINT`, `BING_SEARCH_MARKET`, `BING_SEARCH_COUNT`

## Распределение ответственности

Подробная карта ролей: `docs/TEAM_MAP.md`

