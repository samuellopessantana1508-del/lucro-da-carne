import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { editorialPreview, getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog: custo, rendimento e preço da carne",
  description:
    "Artigos práticos para açougues e casas de carne: como calcular custo real por kg, rendimento, quebra, margem e markup.",
  alternates: { canonical: "/blog" },
  ...(editorialPreview ? { robots: { index: false, follow: false } } : {}),
};

export default function BlogIndexPage() {
  const posts = getAllPosts(editorialPreview);
  const sections = [
    ["desossa", "Desossa e rendimento"],
    ["preco", "Preço, margem e markup"],
    ["estoque", "CMV, estoque e perdas"],
    ["fornecedores", "Compras e fornecedores"],
  ].filter(([, category]) => posts.some((post) => post.category === category));
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#8B6914]">Lucro da Carne</p>
        <h1 className="mt-2 text-2xl font-bold text-[#4A0F14] sm:text-3xl">
          Guia do açougueiro
        </h1>
        <p className="mt-3 max-w-xl text-[#625B55]">
          Contas de desossa, preço e estoque para decidir o que comprar e quanto cobrar no balcão.
        </p>
        {editorialPreview && (
          <p className="mt-4 rounded-md border border-[#8B6914] px-3 py-2 text-sm">
            Prévia editorial. As páginas em revisão não entram no sitemap.
          </p>
        )}
        {sections.length > 1 && (
          <nav aria-label="Assuntos" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4A0F14]">
            {sections.map(([id, category]) => <a key={id} href={`#${id}`} className="underline">{category}</a>)}
          </nav>
        )}
        {sections.map(([id, category]) => (
          <section key={id} id={id} className="mt-10 scroll-mt-24" aria-labelledby={`guia-${id}`}>
            <h2 id={`guia-${id}`} className="border-b border-[#8B6914]/30 pb-2 text-xl font-bold text-[#4A0F14]">{category}</h2>
            <ul className="divide-y divide-[#8B6914]/20">
              {posts.filter((post) => post.category === category).map((post) => (
                <li key={post.slug} className="py-4">
                  <h3 className="text-lg font-semibold text-[#4A0F14]">
                    <Link href={`/blog/${post.slug}`} className="hover:underline">{post.title}</Link>
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-[#625B55]">{post.description}</p>
                  {post.status !== "published" && (
                    <p className="mt-1 text-xs text-[#625B55]">{post.status === "technical" ? "Revisão técnica pendente" : "Em revisão"}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
