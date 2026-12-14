import { NextResponse } from "next/server";
import { listCategories } from "@/lib/db";

export async function GET() {
  try {
    const categories = await listCategories();
    return NextResponse.json({ categories: categories.filter((c) => c.is_active) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load categories." },
      { status: 500 }
    );
  }
}
