import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

// Artigos em src/content/blog/<slug>.md. As páginas são geradas no build (estáticas):
// o conteúdo é próprio e confiável, por isso o HTML do Markdown é renderizado direto.

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  author: string;
  authorRole: string;
  published: string;
  updated: string;
  html: string;
  category: string;
  status: "published" | "review" | "technical";
};

export const editorialPreview = process.env.BLOG_EDITORIAL_PREVIEW === "1";

const DIR = path.join(process.cwd(), "src/content/blog");

function parse(slug: string, raw: string): BlogPost {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`Artigo sem frontmatter: ${slug}`);
  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const key of ["title", "description", "author", "published"]) {
    if (!meta[key]) throw new Error(`Artigo ${slug} sem ${key}`);
  }
  const rendered = marked.parse(match[2], { gfm: true, async: false }) as string;
  // A link to a draft is plain text in production until its destination goes live.
  const html = editorialPreview ? rendered : rendered.replace(
    /<a href="\/blog\/([a-z0-9-]+)">([\s\S]*?)<\/a>/g,
    (_link, destination: string, label: string) => {
      const target = path.join(DIR, `${destination}.md`);
      if (!fs.existsSync(target)) return label;
      const header = fs.readFileSync(target, "utf8").split("\n---\n", 1)[0];
      return /^status:\s*(review|technical)\s*$/m.test(header) ? label : _link;
    },
  );
  return {
    slug,
    title: meta.title,
    description: meta.description,
    author: meta.author,
    authorRole: meta.authorRole ?? "",
    published: meta.published,
    updated: meta.updated ?? meta.published,
    category: meta.category ?? "Desossa e rendimento",
    status: meta.status === "review" || meta.status === "technical" ? meta.status : "published",
    // Tabelas largas rolam dentro do próprio bloco no celular.
    html: html.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, "</table></div>"),
  };
}

export function getAllPosts(includeDrafts = false): BlogPost[] {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parse(f.replace(/\.md$/, ""), fs.readFileSync(path.join(DIR, f), "utf8")))
    .filter((post) => includeDrafts || post.status === "published")
    .sort((a, b) => (a.published < b.published ? 1 : a.published > b.published ? -1 : a.slug.localeCompare(b.slug)));
}

export function getPost(slug: string): BlogPost | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(DIR, `${slug}.md`);
  const post = fs.existsSync(file) ? parse(slug, fs.readFileSync(file, "utf8")) : null;
  return post && (post.status === "published" || editorialPreview) ? post : null;
}

export function formatDatePtBR(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}
