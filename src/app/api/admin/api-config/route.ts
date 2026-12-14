import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/lib/env";
import { withAdminAuth } from "@/lib/security/admin-route";

export async function GET() {
  return withAdminAuth(async () => {
    return NextResponse.json({
      integrations: getIntegrationStatus(),
    });
  });
}
