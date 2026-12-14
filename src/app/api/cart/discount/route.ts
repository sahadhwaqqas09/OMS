import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setCartDiscountCode } from "@/lib/db";
import { getOrCreateCartToken } from "@/lib/security/cart-cookie";

const schema = z.object({
  code: z.string().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const { code } = schema.parse(await req.json());
    const { token } = await getOrCreateCartToken();
    const cart = await setCartDiscountCode(token, code);
    return NextResponse.json({ cart });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not apply discount code." },
      { status: 400 }
    );
  }
}
