import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug, listProducts } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await getProductBySlug(slug, false);
    if (!product) {
      return NextResponse.json({ error: "Perfume not found." }, { status: 404 });
    }
    const all = await listProducts({ includeUnpublished: false });
    const related = all
      .filter((p) => p.id !== product.id)
      .sort((a, b) => {
        const sameFamilyA = a.fragrance_family === product.fragrance_family ? 1 : 0;
        const sameFamilyB = b.fragrance_family === product.fragrance_family ? 1 : 0;
        return sameFamilyB - sameFamilyA || b.popularity_score - a.popularity_score;
      })
      .slice(0, 4);

    return NextResponse.json({ product, related });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load product." },
      { status: 500 }
    );
  }
}
