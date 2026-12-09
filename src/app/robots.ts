import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/calculadora", "/planos", "/termos-de-uso", "/politica-de-privacidade", "/cancelamento-e-reembolso"],
      // Áreas privadas usam meta noindex (precisam ser rastreáveis para o noindex ser lido).
      // robots.txt não é controle de acesso: a proteção real é login + RLS no Supabase.
      disallow: ["/admin"],
    },
    sitemap: "https://lucrodacarne.com.br/sitemap.xml",
  };
}
