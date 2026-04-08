const {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun
} = require("docx");

const PAGE_MARGIN = 720;

function normalizeText(value) {
  return String(value || "").trim();
}

function formatDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("uk-UA", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function createTitleParagraph(title) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: {
      after: 180
    },
    children: [
      new TextRun({
        text: title || "Отчёт",
        bold: true,
        color: "1F4E79",
        size: 34
      })
    ]
  });
}

function createSubtitleParagraph(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: {
      after: 320
    },
    border: {
      bottom: {
        color: "D9E2F3",
        style: BorderStyle.SINGLE,
        size: 6,
        space: 1
      }
    },
    children: [
      new TextRun({
        text,
        italics: true,
        color: "666666",
        size: 20
      })
    ]
  });
}

function createSectionHeading(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: {
      before: 240,
      after: 120
    }
  });
}

function createMetaParagraph(label, value) {
  return new Paragraph({
    spacing: {
      after: 80
    },
    children: [
      new TextRun({
        text: `${label}: `,
        bold: true
      }),
      new TextRun({
        text: value || "—"
      })
    ]
  });
}

function createNoteParagraph(text) {
  return new Paragraph({
    spacing: {
      after: 120
    },
    children: [
      new TextRun({
        text,
        italics: true,
        color: "7F6000"
      })
    ]
  });
}

function createEmptyParagraph(text) {
  return new Paragraph({
    spacing: {
      after: 120
    },
    children: [
      new TextRun({
        text,
        italics: true,
        color: "666666"
      })
    ]
  });
}

function createBodyParagraphs(text) {
  const paragraphs = normalizeText(text)
    .split(/\r?\n\s*\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!paragraphs.length) {
    return [createEmptyParagraph("Данные отсутствуют.")];
  }

  return paragraphs.map(
    (item) =>
      new Paragraph({
        text: item,
        spacing: {
          after: 160
        }
      })
  );
}

function createSearchResultParagraphs(result, index) {
  const paragraphs = [
    new Paragraph({
      spacing: {
        before: 120,
        after: 70
      },
      children: [
        new TextRun({
          text: `${index + 1}. ${result.title || "Результат поиска"}`,
          bold: true,
          color: "2F5597",
          size: 24
        })
      ]
    }),
    new Paragraph({
      text: result.snippet || "Фрагмент отсутствует.",
      spacing: {
        after: 70
      }
    })
  ];

  if (result.url) {
    paragraphs.push(createMetaParagraph("Источник", result.url));
  }

  if (typeof result.score === "number") {
    paragraphs.push(createMetaParagraph("Релевантность", result.score.toFixed(2)));
  }

  if (result.source) {
    paragraphs.push(createMetaParagraph("Коллекция", result.source));
  }

  return paragraphs;
}

function createWordModule() {
  return {
    async generateDocx({
      title,
      originalText,
      translatedText,
      workingText,
      language,
      search
    }) {
      const sourceText = normalizeText(originalText) || normalizeText(workingText);
      const preparedTranslation = normalizeText(translatedText);
      const shouldRenderTranslation = preparedTranslation && preparedTranslation !== sourceText;
      const children = [
        createTitleParagraph(title || "Результат обработки"),
        createSubtitleParagraph(`Сформировано: ${formatDate(new Date())}`)
      ];

      children.push(
        createSectionHeading(shouldRenderTranslation ? "Исходный текст" : "Текст"),
        ...createBodyParagraphs(sourceText)
      );

      if (shouldRenderTranslation) {
        children.push(
          createSectionHeading(`Перевод (${language || "auto"})`),
          ...createBodyParagraphs(preparedTranslation)
        );
      }

      if (search) {
        children.push(createSectionHeading("Результаты поиска"));
        children.push(createMetaParagraph("Провайдер", search.providerLabel));
        children.push(createMetaParagraph("Запрос", search.query));
        children.push(createMetaParagraph("Время поиска", formatDate(search.generatedAt)));

        if (search.warning) {
          children.push(createNoteParagraph(search.warning));
        }

        if (search.results.length) {
          for (const [index, result] of search.results.entries()) {
            children.push(...createSearchResultParagraphs(result, index));
          }
        } else {
          children.push(createEmptyParagraph(search.message || "Поиск не вернул результатов."));
        }
      }

      const doc = new Document({
        sections: [
          {
            properties: {
              page: {
                margin: {
                  top: PAGE_MARGIN,
                  right: PAGE_MARGIN,
                  bottom: PAGE_MARGIN,
                  left: PAGE_MARGIN
                }
              }
            },
            children
          }
        ]
      });

      return Packer.toBuffer(doc);
    }
  };
}

module.exports = { createWordModule };
