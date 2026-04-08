# ENV Structure

Каждый файл отвечает за свой модуль:

- `.env.shared` - общие переменные проекта
- `.env.bot` - Telegram Bot
- `.env.vision` - OCR / Computer Vision
- `.env.speech` - Speech + Translator
- `.env.search` - Search + дополнительные источники
- `.env.devops` - инфраструктура, storage, key vault, мониторинг

Локальные переопределения:

- `.env.shared.local`
- `.env.bot.local`
- `.env.vision.local`
- `.env.speech.local`
- `.env.search.local`
- `.env.devops.local`

`.local` файлы загружаются последними и имеют более высокий приоритет.

## Быстрый старт

1. `npm run env:init`
2. Заполнить созданные файлы в папке `env/`
3. `npm install`
4. `npm run dev`

