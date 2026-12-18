import { readFile } from "node:fs/promises";
import path from "node:path";
import { portfolioDemos } from "../../../lib/portfolio-demos";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return portfolioDemos.map(({ slug }) => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demo = portfolioDemos.find(project => project.slug === slug);
  if (!demo) return new Response("Demonstração não encontrada.", { status: 404 });

  const html = await readFile(path.join(process.cwd(), "public", "portfolio-demos", demo.slug, "index.html"), "utf8");
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
