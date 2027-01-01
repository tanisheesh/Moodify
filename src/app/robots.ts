import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

// Google needs the OpenAPI file to render /api-docs.
const ACCESS = { allow: ["/", "/api/openapi.json"], disallow: ["/api/"] };

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", ...ACCESS },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "ClaudeBot",
          "PerplexityBot",
          "Google-Extended",
        ],
        ...ACCESS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
