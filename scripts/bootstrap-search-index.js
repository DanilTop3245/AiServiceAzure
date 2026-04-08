const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const axios = require("axios");
const { loadEnv } = require("../src/config/loadEnv");

const API_VERSION = "2024-07-01";
const DEFAULT_INDEX_NAME = "aiserviceazure-docs";
const SOURCE_FILES = ["README.md", "docs/TEAM_MAP.md", "env/README.md"];

function normalizeEndpoint(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function normalizeText(value) {
  return String(value || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildDocumentId(relativePath, sectionTitle, index) {
  const hash = crypto
    .createHash("sha1")
    .update(`${relativePath}:${sectionTitle}:${index}`)
    .digest("hex");

  return hash.slice(0, 32);
}

function splitMarkdownSections(relativePath, content) {
  const lines = String(content || "").split(/\r?\n/);
  const sections = [];
  let currentHeading = "Overview";
  let currentLines = [];

  function pushCurrentSection() {
    const normalized = normalizeText(currentLines.join("\n"));
    if (!normalized) {
      return;
    }

    sections.push({
      title: `${path.basename(relativePath)} / ${currentHeading}`,
      content: normalized,
      path: relativePath.replace(/\\/g, "/"),
      section: currentHeading,
      source: path.basename(relativePath)
    });
  }

  for (const line of lines) {
    const headingMatch = /^(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (headingMatch) {
      pushCurrentSection();
      currentHeading = headingMatch[2].trim();
      currentLines = [];
      continue;
    }

    currentLines.push(line);
  }

  pushCurrentSection();

  return sections.map((section, index) => ({
    id: buildDocumentId(relativePath, section.section, index),
    ...section
  }));
}

async function loadSourceDocuments(rootDir) {
  const documents = [];

  for (const relativePath of SOURCE_FILES) {
    const absolutePath = path.join(rootDir, relativePath);
    const content = await fs.readFile(absolutePath, "utf8");
    documents.push(...splitMarkdownSections(relativePath, content));
  }

  return documents;
}

function createIndexDefinition(indexName) {
  return {
    name: indexName,
    fields: [
      {
        name: "id",
        type: "Edm.String",
        key: true,
        searchable: false,
        filterable: true,
        retrievable: true
      },
      {
        name: "title",
        type: "Edm.String",
        searchable: true,
        retrievable: true
      },
      {
        name: "content",
        type: "Edm.String",
        searchable: true,
        retrievable: true
      },
      {
        name: "path",
        type: "Edm.String",
        searchable: true,
        filterable: true,
        retrievable: true
      },
      {
        name: "section",
        type: "Edm.String",
        searchable: true,
        filterable: true,
        retrievable: true
      },
      {
        name: "source",
        type: "Edm.String",
        searchable: true,
        filterable: true,
        retrievable: true
      }
    ]
  };
}

function createClient(endpoint, key) {
  return axios.create({
    baseURL: endpoint,
    timeout: 30000,
    headers: {
      "Content-Type": "application/json",
      "api-key": key
    }
  });
}

async function createOrUpdateIndex(client, indexName) {
  const response = await client.put(
    `/indexes('${encodeURIComponent(indexName)}')?api-version=${API_VERSION}`,
    createIndexDefinition(indexName)
  );

  return response.data;
}

async function uploadDocuments(client, indexName, documents) {
  const response = await client.post(
    `/indexes('${encodeURIComponent(indexName)}')/docs/search.index?api-version=${API_VERSION}`,
    {
      value: documents.map((document) => ({
        "@search.action": "mergeOrUpload",
        ...document
      }))
    }
  );

  return response.data;
}

async function testSearch(client, indexName, query) {
  const response = await client.post(
    `/indexes('${encodeURIComponent(indexName)}')/docs/search.post.search?api-version=${API_VERSION}`,
    {
      search: query,
      top: 3,
      count: true,
      searchMode: "any"
    }
  );

  return response.data;
}

async function main() {
  loadEnv();

  const rootDir = path.resolve(__dirname, "..");
  const endpoint = normalizeEndpoint(process.env.AZURE_SEARCH_ENDPOINT);
  const key = process.env.AZURE_SEARCH_KEY;
  const indexName = process.env.AZURE_SEARCH_INDEX || DEFAULT_INDEX_NAME;
  const query = process.argv[2] || "Telegram bot";

  if (!endpoint || !key) {
    throw new Error("AZURE_SEARCH_ENDPOINT and AZURE_SEARCH_KEY are required.");
  }

  const client = createClient(endpoint, key);
  const documents = await loadSourceDocuments(rootDir);

  await createOrUpdateIndex(client, indexName);
  const uploadResult = await uploadDocuments(client, indexName, documents);
  const searchResult = await testSearch(client, indexName, query);

  console.log(
    JSON.stringify(
      {
        endpoint,
        indexName,
        documentsUploaded: documents.length,
        uploadSucceeded: uploadResult.value.filter((item) => item.status === true).length,
        testQuery: query,
        resultCount: Array.isArray(searchResult.value) ? searchResult.value.length : 0,
        topResults: (searchResult.value || []).slice(0, 3).map((item) => ({
          title: item.title,
          path: item.path,
          score: item["@search.score"]
        }))
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  const status = error.response?.status;
  const details = error.response?.data || error.message;
  console.error(
    JSON.stringify(
      {
        error: true,
        status,
        details
      },
      null,
      2
    )
  );
  process.exit(1);
});
