import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { editorialPreview, formatDatePtBR, getAllPosts, getPost } from "@/lib/blog";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts(editorialPreview).map((post) => ({ slug: post.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    ...(editorialPreview ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      publishedTime: post.published,
      modifiedTime: post.updated,
      authors: [post.author],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  // Dados estruturados que correspondem ao conteúdo visível da página.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.published,
    dateModified: post.updated,
    inLanguage: "pt-BR",
    author: { "@type": post.author === "Redação Lucro da Carne" ? "Organization" : "Person", name: post.author },
    publisher: { "@type": "Organization", name: "Lucro da Carne", url: "https://lucrodacarne.com.br" },
    mainEntityOfPage: `https://lucrodacarne.com.br/blog/${post.slug}`,
  };

  const related = getAllPosts(editorialPreview)
    .filter((other) => other.category === post.category && other.slug !== post.slug)
    .slice(0, 3);
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Guia do açougueiro", item: "https://lucrodacarne.com.br/blog" },
      { "@type": "ListItem", position: 2, name: post.title, item: `https://lucrodacarne.com.br/blog/${post.slug}` },
    ],
  };

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {!editorialPreview && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumbs]).replace(/</g, "\\u003c") }}
          />
        )}
        <nav aria-label="Trilha" className="text-sm text-[#625B55]">
          <Link href="/blog" className="hover:underline">
            Guia do açougueiro
          </Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{post.title}</span>
        </nav>
        <article className="mt-3">
          {post.status !== "published" && (
            <p className="mb-4 rounded-md border border-[#8B6914] p-2 text-sm">
              {post.status === "technical" ? "Rascunho: revisão técnica pendente." : "Prévia editorial: texto não publicado."}
            </p>
          )}
          <h1 className="text-2xl font-bold leading-tight text-[#4A0F14] sm:text-4xl">{post.title}</h1>
          <p className="mt-3 text-sm text-[#625B55]">
            Por {post.author}
            {post.authorRole ? `, ${post.authorRole}` : ""} ·{" "}
            <time dateTime={post.published}>{formatDatePtBR(post.published)}</time>
            {post.updated !== post.published && (
              <>
                {" "}· atualizado em <time dateTime={post.updated}>{formatDatePtBR(post.updated)}</time>
              </>
            )}
          </p>
          <aside className="mt-6 rounded-lg border border-[#8B6914]/30 bg-[#F7F1E8] p-4 text-sm text-[#4A0F14]" aria-label="Calculadora de desossa">
            <p>Tem um lote pesado? Use o peso comprado, o valor pago e o peso vendável para conferir o custo real por quilo.</p>
            {/* Um link normal preserva o artigo como referência na chegada à calculadora. */}
            <a className="mt-2 inline-block font-semibold underline" href="/calculadora">
              Calcular com meus números, sem cadastro
            </a>
          </aside>
          <div className="article-copy mt-8" dangerouslySetInnerHTML={{ __html: post.html }} />
        </article>
        {related.length > 0 && (
          <aside className="mt-10 border-t border-[#8B6914]/30 pt-4" aria-labelledby="related-title">
            <h2 id="related-title" className="font-semibold text-[#4A0F14]">Leia também</h2>
            <ul className="mt-2 space-y-2">
              {related.map((other) => (
                <li key={other.slug}><Link className="text-[#4A0F14] underline" href={`/blog/${other.slug}`}>{other.title}</Link></li>
              ))}
            </ul>
          </aside>
        )}
      </main>
    </>
  );
}
