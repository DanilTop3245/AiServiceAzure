const axios = require("axios");

const DEFAULT_AZURE_API_VERSION = "2024-07-01";
const DEFAULT_AZURE_TOP = 5;
const DEFAULT_BING_TOP = 5;
const DEFAULT_BING_ENDPOINT = "https://api.bing.microsoft.com/v7.0/search";
const DEFAULT_BING_MARKET = "en-US";
const REQUEST_TIMEOUT_MS = 15000;
const MAX_QUERY_LENGTH = 500;
const MAX_SNIPPET_LENGTH = 280;
const MAX_KEYWORD_QUERY_LENGTH = 140;

function normalizeEndpoint(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function normalizeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function truncateText(value, maxLength) {
  if (!value || value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}...`;
}

function normalizeQuery(value) {
  return truncateText(normalizeText(value), MAX_QUERY_LENGTH);
}

function normalizeSnippet(value) {
  return truncateText(normalizeText(value), MAX_SNIPPET_LENGTH);
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function hasValue(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function pickFirstString(item, fields) {
  for (const field of fields) {
    const value = item?.[field];
    if (hasValue(value)) {
      return value.trim();
    }
  }

  return "";
}

function mergeWarnings(...values) {
  return values.filter(Boolean).join(" ");
}

function formatAxiosError(prefix, error) {
  const status = error.response?.status;
  const details =
    error.response?.data?.error?.message ||
    error.response?.data?.message ||
    error.message ||
    "Unknown error";

  return status ? `${prefix} (${status}): ${details}` : `${prefix}: ${details}`;
}

function buildSearchResponse({
  provider,
  providerLabel,
  query,
  originalQuery = "",
  results = [],
  message = "",
  warning = ""
}) {
  return {
    provider,
    providerLabel,
    query,
    originalQuery,
    generatedAt: new Date().toISOString(),
    total: results.length,
    results,
    message,
    warning
  };
}

function buildUnavailableResponse(query, message) {
  return buildSearchResponse({
    provider: "unconfigured",
    providerLabel: "Search is not configured",
    query,
    originalQuery: query,
    message
  });
}

function extractKeywords(text) {
  const stopWords = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "is", "it", "of", "on", "or", "that", "the", "this", "to", "with"
  ]);

  const tokens = normalizeText(text).match(/[\p{L}\p{N}][\p{L}\p{N}_-]*/gu) || [];
  const unique = [];
  const seen = new Set();

  for (const token of tokens) {
    const normalized = token.toLowerCase();
    if (normalized.length < 3 || stopWords.has(normalized) || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    unique.push(normalized);

    if (unique.length >= 8) {
      break;
    }
  }

  return unique;
}

function buildPreparedQuery(rawQuery) {
  const normalized = normalizeQuery(rawQuery);
  if (!normalized) {
    return {
      originalQuery: normalized,
      query: normalized,
      warning: ""
    };
  }

  if (normalized.length <= 120) {
    return {
      originalQuery: normalized,
      query: normalized,
      warning: ""
    };
  }

  const keywords = extractKeywords(normalized);
  if (!keywords.length) {
    return {
      originalQuery: normalized,
      query: truncateText(normalized, 120),
      warning: "Query was shortened for better relevance."
    };
  }

  const query = truncateText(keywords.join(" "), MAX_KEYWORD_QUERY_LENGTH);
  return {
    originalQuery: normalized,
    query,
    warning: query !== normalized ? "Query was reduced to keywords for better relevance." : ""
  };
}

function extractAzureSnippet(item) {
  const captions = Array.isArray(item?.["@search.captions"]) ? item["@search.captions"] : [];
  const captionText = captions.find((caption) => hasValue(caption?.text))?.text;

  return (
    normalizeSnippet(captionText) ||
    normalizeSnippet(
      pickFirstString(item, [
        "content",
        "snippet",
        "description",
        "text",
        "chunk",
        "summary",
        "metadata_storage_content",
        "overview"
      ])
    ) ||
    "Snippet not available."
  );
}

function buildAzureResult(item, index) {
  return {
    id: pickFirstString(item, ["id", "key", "documentId"]) || `azure-${index + 1}`,
    title: pickFirstString(item, ["title", "name", "heading"]) || `Result ${index + 1}`,
    snippet: extractAzureSnippet(item),
    url: pickFirstString(item, [
      "url",
      "path",
      "filePath",
      "sourceUrl",
      "source_url",
      "metadata_storage_path",
      "metadata_storage_name"
    ]),
    source: pickFirstString(item, ["source", "sourceName", "category", "section", "path"]) || "Azure AI Search",
    score: item?.["@search.rerankerScore"] ?? item?.["@search.score"] ?? null
  };
}

function buildBingResult(item, index) {
  return {
    id: item?.id || `bing-${index + 1}`,
    title: normalizeText(item?.name) || `Result ${index + 1}`,
    snippet: normalizeSnippet(item?.snippet) || "Snippet not available.",
    url: normalizeText(item?.url),
    source: normalizeText(item?.displayUrl) || "Bing Web Search",
    score: null
  };
}

function createSearchModule() {
  const providerPreference = String(process.env.SEARCH_PROVIDER || "auto").trim().toLowerCase();
  const azureEndpoint = normalizeEndpoint(process.env.AZURE_SEARCH_ENDPOINT);
  const azureKey = process.env.AZURE_SEARCH_KEY;
  const azureIndex = normalizeText(process.env.AZURE_SEARCH_INDEX);
  const azureApiVersion = process.env.AZURE_SEARCH_API_VERSION || DEFAULT_AZURE_API_VERSION;
  const azureTop = parsePositiveInt(process.env.AZURE_SEARCH_TOP, DEFAULT_AZURE_TOP);
  const azureSemanticConfiguration = process.env.AZURE_SEARCH_SEMANTIC_CONFIGURATION;
  const azureQueryLanguage = process.env.AZURE_SEARCH_QUERY_LANGUAGE;
  const azureSearchFields = process.env.AZURE_SEARCH_FIELDS;

  const bingKey = process.env.BING_SEARCH_KEY;
  const bingEndpoint = normalizeEndpoint(process.env.BING_SEARCH_ENDPOINT || DEFAULT_BING_ENDPOINT);
  const bingMarket = process.env.BING_SEARCH_MARKET || DEFAULT_BING_MARKET;
  const bingTop = parsePositiveInt(process.env.BING_SEARCH_COUNT, DEFAULT_BING_TOP);

  const canUseAzure = Boolean(azureEndpoint && azureKey);
  const canUseBing = Boolean(bingKey);

  const azureVersions = Array.from(
    new Set([
      azureApiVersion,
      "2024-07-01",
      "2023-11-01",
      "2021-04-30-Preview",
      "2020-06-30"
    ])
  );

  let autoDetectedIndex = "";
  let autoDetectedVersion = "";

  async function listIndexes(version) {
    const url = `${azureEndpoint}/indexes?api-version=${version}`;
    const response = await axios.get(url, {
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        "api-key": azureKey
      }
    });

    return Array.isArray(response.data?.value) ? response.data.value : [];
  }

  async function detectAzureIndexAndVersion() {
    if (hasValue(autoDetectedIndex) && hasValue(autoDetectedVersion)) {
      return {
        indexName: autoDetectedIndex,
        version: autoDetectedVersion,
        warning: `Azure index was auto-selected: ${autoDetectedIndex}.`
      };
    }

    let lastError = null;

    for (const version of azureVersions) {
      try {
        const indexes = await listIndexes(version);
        const firstIndexName = normalizeText(indexes?.[0]?.name);
        if (!firstIndexName) {
          throw new Error("No index found in Azure Search service.");
        }

        autoDetectedIndex = firstIndexName;
        autoDetectedVersion = version;

        return {
          indexName: autoDetectedIndex,
          version: autoDetectedVersion,
          warning: `Azure index was auto-selected: ${autoDetectedIndex}.`
        };
      } catch (error) {
        lastError = error;
      }
    }

    throw new Error(
      formatAxiosError(
        "Cannot auto-detect AZURE_SEARCH_INDEX. Set AZURE_SEARCH_INDEX explicitly",
        lastError
      )
    );
  }

  async function runAzureSearch(indexName, version, query, originalQuery, warning = "") {
    const url = `${azureEndpoint}/indexes/${encodeURIComponent(indexName)}/docs/search?api-version=${version}`;
    const body = {
      search: query,
      top: azureTop,
      count: true,
      searchMode: "any"
    };

    if (hasValue(azureSearchFields)) {
      body.searchFields = azureSearchFields;
    }

    if (hasValue(azureSemanticConfiguration)) {
      body.queryType = "semantic";
      body.semanticConfiguration = azureSemanticConfiguration;
      body.captions = "extractive|highlight-false";
      body.answers = "extractive|count-3";
    }

    if (hasValue(azureQueryLanguage)) {
      body.queryLanguage = azureQueryLanguage;
    }

    const response = await axios.post(url, body, {
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        "Content-Type": "application/json",
        "api-key": azureKey
      }
    });

    const docs = Array.isArray(response.data?.value) ? response.data.value : [];
    const results = docs.slice(0, azureTop).map(buildAzureResult);

    return buildSearchResponse({
      provider: "azure-ai-search",
      providerLabel: "Azure AI Search",
      query,
      originalQuery,
      results,
      warning,
      message: results.length ? "" : "No matches found in Azure AI Search index."
    });
  }

  async function searchAzure(query, originalQuery, warning = "") {
    if (hasValue(azureIndex)) {
      let lastError = null;

      for (const version of azureVersions) {
        try {
          autoDetectedVersion = version;
          return await runAzureSearch(azureIndex, version, query, originalQuery, warning);
        } catch (error) {
          lastError = error;
        }
      }

      throw new Error(formatAxiosError("Azure AI Search request failed", lastError));
    }

    const detected = await detectAzureIndexAndVersion();
    const mergedWarning = mergeWarnings(warning, detected.warning);
    return runAzureSearch(detected.indexName, detected.version, query, originalQuery, mergedWarning);
  }

  async function searchBing(query, originalQuery, warning = "") {
    const response = await axios.get(bingEndpoint, {
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        "Ocp-Apim-Subscription-Key": bingKey
      },
      params: {
        q: query,
        count: bingTop,
        mkt: bingMarket,
        responseFilter: "Webpages"
      }
    });

    const docs = Array.isArray(response.data?.webPages?.value) ? response.data.webPages.value : [];
    const results = docs.slice(0, bingTop).map(buildBingResult);

    return buildSearchResponse({
      provider: "bing-web-search",
      providerLabel: "Bing Web Search",
      query,
      originalQuery,
      results,
      warning,
      message: results.length ? "" : "Bing returned no results for this query."
    });
  }

  return {
    async searchText(rawQuery) {
      const { originalQuery, query, warning: queryWarning } = buildPreparedQuery(rawQuery);

      if (!query) {
        return buildUnavailableResponse(query, "Empty search query.");
      }

      if (providerPreference === "azure") {
        if (!canUseAzure) {
          return buildUnavailableResponse(
            query,
            "Azure AI Search is not configured. Set AZURE_SEARCH_ENDPOINT and AZURE_SEARCH_KEY."
          );
        }

        return searchAzure(query, originalQuery, queryWarning);
      }

      if (providerPreference === "bing") {
        if (!canUseBing) {
          return buildUnavailableResponse(
            query,
            "Bing Search is not configured. Set BING_SEARCH_KEY."
          );
        }

        return searchBing(query, originalQuery, queryWarning);
      }

      if (canUseAzure) {
        try {
          const azureResponse = await searchAzure(query, originalQuery, queryWarning);
          if (azureResponse.results.length > 0 || !canUseBing) {
            return azureResponse;
          }

          return searchBing(
            query,
            originalQuery,
            mergeWarnings(queryWarning, "Azure returned no results, showing Bing fallback.")
          );
        } catch (error) {
          if (canUseBing) {
            return searchBing(
              query,
              originalQuery,
              mergeWarnings(queryWarning, `Azure unavailable: ${error.message}`)
            );
          }

          throw error;
        }
      }

      if (canUseBing) {
        return searchBing(query, originalQuery, queryWarning);
      }

      return buildUnavailableResponse(
        query,
        "Search is not configured. Provide Azure Search or Bing credentials in env/.env.search."
      );
    }
  };
}

module.exports = { createSearchModule };