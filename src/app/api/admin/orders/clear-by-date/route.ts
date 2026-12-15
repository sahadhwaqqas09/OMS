import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteOrdersByDate, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getClientIp } from "@/lib/security/rate-limit";

const schema = z
  .object({
    dateFrom: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    dateTo: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .refine((d) => Boolean(d.dateFrom || d.dateTo), {
    message: "Please choose at least a start date or end date to clear orders.",
  });

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = schema.parse(await req.json());
      const deletedCount = await deleteOrdersByDate({
        dateFrom: body.dateFrom,
        dateTo: body.dateTo,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "ORDERS_CLEARED_BY_DATE",
        resource_type: "order",
        details: { dateFrom: body.dateFrom ?? null, dateTo: body.dateTo ?? null, deletedCount },
        ip_address: getClientIp(req.headers),
      });

      return NextResponse.json({ deletedCount });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json(
          { error: err.errors[0]?.message ?? "Invalid date range." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to clear orders by date." },
        { status: 400 }
      );
    }
  });
}
