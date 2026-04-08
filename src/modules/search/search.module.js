const axios = require("axios");

function createSearchModule() {
  const endpoint = process.env.AZURE_SEARCH_ENDPOINT;
  const key = process.env.AZURE_SEARCH_KEY;
  const index = process.env.AZURE_SEARCH_INDEX;

  return {
    async searchText(query) {
      if (!endpoint || !key || !index) {
        return [
          {
            title: "Search не настроен",
            snippet: `Запрос: ${query}`
          }
        ];
      }

      const url = `${endpoint}/indexes/${index}/docs/search?api-version=2024-07-01`;
      const response = await axios.post(
        url,
        {
          search: query,
          top: 5
        },
        {
          headers: {
            "Content-Type": "application/json",
            "api-key": key
          }
        }
      );

      const docs = response.data?.value || [];
      return docs.map((item) => ({
        title: item.title || item.name || "Result",
        snippet: item.content || item.description || JSON.stringify(item)
      }));
    }
  };
}

module.exports = { createSearchModule };

