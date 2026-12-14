import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addOrUpdateCartItem,
  getCartByToken,
  removeCartItem,
  updateCartItemDetails,
} from "@/lib/db";
import { getCartCookieOptions, getOrCreateCartToken, CART_COOKIE_NAME } from "@/lib/security/cart-cookie";

const addSchema = z.object({
  product_id: z.string().min(1),
  volume_id: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

const patchSchema = z.object({
  cart_item_id: z.string().min(1),
  quantity: z.number().int().min(0).max(20).optional(),
  volume_id: z.string().min(1).optional(),
});

export async function GET() {
  try {
    const { token, isNew } = await getOrCreateCartToken();
    const cart = await getCartByToken(token);
    const res = NextResponse.json({ cart });
    if (isNew) {
      res.cookies.set(CART_COOKIE_NAME, token, getCartCookieOptions());
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load shopping bag." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = addSchema.parse(await req.json());
    const { token, isNew } = await getOrCreateCartToken();
    const cart = await addOrUpdateCartItem(token, body);
    const res = NextResponse.json({ cart });
    if (isNew) {
      res.cookies.set(CART_COOKIE_NAME, token, getCartCookieOptions());
    }
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not add fragrance to bag.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = patchSchema.parse(await req.json());
    const { token, isNew } = await getOrCreateCartToken();
    const cart = await updateCartItemDetails(token, body.cart_item_id, {
      quantity: body.quantity,
      volume_id: body.volume_id,
    });
    const res = NextResponse.json({ cart });
    if (isNew) {
      res.cookies.set(CART_COOKIE_NAME, token, getCartCookieOptions());
    }
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not update bag item.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const itemId = req.nextUrl.searchParams.get("itemId");
    if (!itemId) {
      return NextResponse.json({ error: "itemId is required." }, { status: 400 });
    }
    const { token } = await getOrCreateCartToken();
    const cart = await removeCartItem(token, itemId);
    return NextResponse.json({ cart });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to remove item." },
      { status: 400 }
    );
  }
}
