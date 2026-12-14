import { NextResponse } from "next/server";
import { listPublicActiveDiscounts } from "@/lib/db";

export async function GET() {
  try {
    const discounts = await listPublicActiveDiscounts();
    return NextResponse.json({ discounts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load active coupons." },
      { status: 500 }
    );
  }
}
