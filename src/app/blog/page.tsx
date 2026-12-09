import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { formatDatePtBR, getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog: custo, rendimento e preço da carne",
  description:
    "Artigos práticos para açougues e casas de carne: como calcular custo real por kg, rendimento, quebra, margem e markup.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndexPage() {
  const posts = getAllPosts();
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#8B6914]">Blog</p>
        <h1 className="mt-2 text-2xl font-bold text-[#4A0F14] sm:text-3xl">
          Custo, rendimento e preço da carne, com a conta feita
        </h1>
        <p className="mt-3 text-[#625B55]">
          Cada artigo responde uma dúvida do balcão com fórmula e exemplo que você pode conferir.
        </p>
        <ul className="mt-8 space-y-4">
          {posts.map((post) => (
            <li key={post.slug} className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#4A0F14]">
                <Link href={`/blog/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#625B55]">{post.description}</p>
              <p className="mt-3 text-xs text-[#625B55]">
                <time dateTime={post.published}>{formatDatePtBR(post.published)}</time>
              </p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
