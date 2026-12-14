import { NextRequest, NextResponse } from "next/server";
import { listProducts } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const products = await listProducts({
      family: sp.get("family") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      search: sp.get("search") ?? undefined,
      volumeMl: sp.get("volume") ? Number(sp.get("volume")) : undefined,
      minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
      maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
      inStockOnly: sp.get("inStock") === "true",
      bestSeller: sp.get("bestSeller") === "true",
      newArrival: sp.get("newArrival") === "true",
      featured: sp.get("featured") === "true",
      sort: (sp.get("sort") as "price_asc" | "price_desc" | "newest" | "popularity") || "popularity",
    });

    return NextResponse.json({ products });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products." },
      { status: 500 }
    );
  }
}
