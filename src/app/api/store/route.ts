import { NextResponse } from "next/server";
import { getPublicStoreSettings } from "@/lib/db";

export async function GET() {
  try {
    const store = await getPublicStoreSettings();
    return NextResponse.json({ store });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load store info." },
      { status: 500 }
    );
  }
}
