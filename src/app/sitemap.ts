import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

// Update a date only when that page's content changes.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: "2027-01-02",
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/api-docs`,
      lastModified: "2027-01-02",
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: "2027-01-02",
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: "2027-01-02",
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
