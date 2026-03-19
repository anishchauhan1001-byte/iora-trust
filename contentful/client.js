const env = (typeof import.meta !== "undefined" && import.meta.env) ? import.meta.env : {};

const space = env.VITE_space || "";
const accessToken = env.VITE_AccessToken || "";

function buildUrl(contentType, limit = 10, include = 2) {
  const params = new URLSearchParams({
    access_token: accessToken,
    content_type: contentType,
    limit: String(limit),
    include: String(include)
  });
  return `https://cdn.contentful.com/spaces/${space}/entries?${params.toString()}`;
}

export const client = {
  isConfigured: Boolean(space && accessToken),
  async getEntries({ content_type, limit = 10, include = 2 } = {}) {
    if (!space || !accessToken) {
      throw new Error("Contentful client is not configured. Check VITE_space and VITE_AccessToken.");
    }
    if (!content_type) {
      throw new Error("content_type is required.");
    }

    const response = await fetch(buildUrl(content_type, limit, include));
    if (!response.ok) {
      throw new Error(`Contentful request failed: ${response.status} ${response.statusText}`);
    }
    return response.json();
  }
};
