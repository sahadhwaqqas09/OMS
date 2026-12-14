import { NextResponse } from "next/server";
import { listCustomersWithSummary } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

export async function GET() {
  return withAdminAuth(async () => {
    const customers = await listCustomersWithSummary();
    return NextResponse.json({ customers });
  });
}
