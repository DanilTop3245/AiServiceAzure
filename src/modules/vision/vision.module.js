const axios = require("axios");

function normalizeText(value) {
  return (value || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function pollOperationResult(resultUrl, headers) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const response = await axios.get(resultUrl, { headers });
    const data = response.data;
    const status = String(data.status || "").toLowerCase();

    if (status === "succeeded") {
      return data;
    }

    if (status === "failed") {
      throw new Error("OCR operation failed.");
    }

    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  throw new Error("OCR polling timeout.");
}

function parseInput(input) {
  if (Buffer.isBuffer(input)) {
    return { imageBuffer: input, contentType: "application/octet-stream", imageUrl: "" };
  }

  if (typeof input === "string") {
    return { imageBuffer: null, contentType: "application/octet-stream", imageUrl: input };
  }

  if (input && typeof input === "object") {
    return {
      imageBuffer: input.imageBuffer || null,
      contentType: input.contentType || "application/octet-stream",
      imageUrl: input.imageUrl || ""
    };
  }

  return { imageBuffer: null, contentType: "application/octet-stream", imageUrl: "" };
}

function createVisionModule() {
  const endpoint = process.env.AZURE_VISION_ENDPOINT;
  const key = process.env.AZURE_VISION_KEY;
  const docEndpoint = process.env.AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT;
  const docKey = process.env.AZURE_DOCUMENT_INTELLIGENCE_KEY;
  const readLanguage = process.env.AZURE_VISION_READ_LANGUAGE;

  return {
    async extractTextFromImage(input) {
      const { imageBuffer, contentType, imageUrl } = parseInput(input);

      if (docEndpoint && docKey && imageUrl) {
        const analyzeUrl =
          `${docEndpoint}/documentintelligence/documentModels/prebuilt-read:analyze` +
          "?api-version=2024-11-30";

        const analyzeResponse = await axios.post(
          analyzeUrl,
          { urlSource: imageUrl },
          {
            headers: {
              "Ocp-Apim-Subscription-Key": docKey,
              "Content-Type": "application/json"
            }
          }
        );

        const operationUrl = analyzeResponse.headers["operation-location"];
        if (!operationUrl) {
          throw new Error("Document Intelligence operation-location is missing.");
        }

        const result = await pollOperationResult(operationUrl, {
          "Ocp-Apim-Subscription-Key": docKey
        });

        return normalizeText(result?.analyzeResult?.content || "");
      }

      if (!endpoint || !key) {
        return "Vision module is not configured. Set AZURE_VISION_ENDPOINT/AZURE_VISION_KEY.";
      }

      const submitUrl = readLanguage
        ? `${endpoint}/vision/v3.2/read/analyze?language=${encodeURIComponent(readLanguage)}`
        : `${endpoint}/vision/v3.2/read/analyze`;
      const submitResponse = await axios.post(
        submitUrl,
        imageBuffer || { url: imageUrl },
        {
          headers: {
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": imageBuffer ? contentType : "application/json"
          }
        }
      );

      const operationUrl = submitResponse.headers["operation-location"];
      if (!operationUrl) {
        throw new Error("Vision operation-location is missing.");
      }

      const result = await pollOperationResult(operationUrl, {
        "Ocp-Apim-Subscription-Key": key
      });

      const lines =
        result?.analyzeResult?.readResults
          ?.flatMap((page) => page.lines || [])
          ?.map((line) => line.text) || [];

      return normalizeText(lines.join("\n"));
    }
  };
}

module.exports = { createVisionModule };
