import { NextRequest, NextResponse } from "next/server";
import { listOrders } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

export async function GET(req: NextRequest) {
  return withAdminAuth(async () => {
    const sp = req.nextUrl.searchParams;
    const orders = await listOrders({
      search: sp.get("search") ?? undefined,
      paymentStatus: sp.get("paymentStatus") ?? undefined,
      deliveryStatus: sp.get("deliveryStatus") ?? undefined,
      dateFrom: sp.get("dateFrom") ?? undefined,
      dateTo: sp.get("dateTo") ?? undefined,
    });
    return NextResponse.json({ orders });
  });
}
