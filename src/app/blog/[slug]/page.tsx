import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { formatDatePtBR, getAllPosts, getPost } from "@/lib/blog";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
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
    author: { "@type": "Person", name: post.author },
    publisher: { "@type": "Organization", name: "Lucro da Carne", url: "https://lucrodacarne.com.br" },
    mainEntityOfPage: `https://lucrodacarne.com.br/blog/${post.slug}`,
  };

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <nav aria-label="Trilha" className="text-sm text-[#625B55]">
          <Link href="/blog" className="hover:underline">
            Blog
          </Link>
        </nav>
        <article className="mt-3">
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
          <div className="article-copy mt-8" dangerouslySetInnerHTML={{ __html: post.html }} />
        </article>
      </main>
    </>
  );
}
