import type { MetadataRoute } from "next";
import { editorialPreview, getAllPosts } from "@/lib/blog";

const baseUrl = "https://lucrodacarne.com.br";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/planos",
    "/calculadora",
    "/termos-de-uso",
    "/politica-de-privacidade",
    "/cancelamento-e-reembolso",
  ];

  const pages: MetadataRoute.Sitemap = routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/planos" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/planos" || route === "/calculadora" ? 0.9 : 0.5,
  }));

  if (editorialPreview) return pages;

  const posts: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(`${post.updated}T12:00:00-03:00`),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...pages, { url: `${baseUrl}/blog`, changeFrequency: "weekly", priority: 0.6 }, ...posts];
}
