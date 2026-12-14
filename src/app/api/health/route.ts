import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    brand: "ONE MAN SHOW PERFUMES",
    status: "ok",
    integrations: getIntegrationStatus(),
  });
}
