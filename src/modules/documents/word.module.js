const { Document, Packer, Paragraph, HeadingLevel } = require("docx");

function createWordModule() {
  return {
    async generateDocx({ title, text }) {
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({
                text: title || "Документ",
                heading: HeadingLevel.HEADING_1
              }),
              new Paragraph({
                text: text || ""
              })
            ]
          }
        ]
      });

      return Packer.toBuffer(doc);
    }
  };
}

module.exports = { createWordModule };

