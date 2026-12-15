import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getOrderById,
  updateOrderAdmin,
  updateShipmentRecord,
  writeAuditLog,
} from "@/lib/db";
import { isDelhiveryConfigured } from "@/lib/env";
import {
  cancelDelhiveryShipment,
  createDelhiveryShipment,
  fetchDelhiveryTracking,
} from "@/lib/integrations/delhivery";
import { withAdminAuth } from "@/lib/security/admin-route";

const actionSchema = z.object({
  orderId: z.string().min(1),
  action: z.enum(["create_delhivery", "sync_tracking", "cancel_delhivery", "manual_update"]),
  manualAwbNumber: z.string().trim().optional(),
  manualStatus: z.string().trim().optional(),
  manualEstimatedDelivery: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = actionSchema.parse(await req.json());
      const order = await getOrderById(body.orderId);
      if (!order) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }

      if (body.action === "create_delhivery") {
        if (!isDelhiveryConfigured()) {
          return NextResponse.json(
            {
              configured: false,
              error:
                "Delhivery API credentials are not configured yet. Real Delhivery shipment creation is disabled; use manual delivery management fallback below.",
            },
            { status: 503 }
          );
        }

        const itemsSummary = (order.items ?? [])
          .map((i) => `${i.product_name} ${i.volume_label} x${i.quantity}`)
          .join(", ");
        const totalQty = (order.items ?? []).reduce((s, i) => s + i.quantity, 0);

        const isCod = order.payment?.gateway === "cod" || order.payment?.method === "cod";

        const result = await createDelhiveryShipment({
          orderNumber: order.order_number,
          customerName: order.customer_name,
          customerPhone: order.customer_mobile,
          address: `${order.shipping_house}, ${order.shipping_street}, ${order.shipping_area}`,
          pinCode: order.shipping_pin_code,
          city: order.shipping_city,
          state: order.shipping_state,
          totalAmountInr: order.total_amount_inr,
          itemsSummary,
          quantity: totalQty,
          isCod,
        });

        await updateShipmentRecord(order.id, {
          courier_partner: "DELHIVERY",
          awb_number: result.awbNumber,
          shipment_status: "Shipment Created",
          courier_status: result.status,
          tracking_url: result.trackingUrl,
          is_manual_fallback: false,
          delhivery_response: result.raw,
        });

        await updateOrderAdmin(order.id, {
          delivery_status: "Shipped",
          order_status: "Shipped",
        });

        await writeAuditLog({
          actor_type: "admin",
          actor_id: session.userId,
          actor_email: session.email,
          action: "DELHIVERY_SHIPMENT_CREATED",
          resource_type: "shipment",
          resource_id: result.awbNumber,
          details: { orderNumber: order.order_number },
        });

        return NextResponse.json({
          success: true,
          awbNumber: result.awbNumber,
          trackingUrl: result.trackingUrl,
        });
      }

      if (body.action === "sync_tracking") {
        if (!isDelhiveryConfigured()) {
          return NextResponse.json(
            { configured: false, error: "Delhivery API token is not configured." },
            { status: 503 }
          );
        }
        const awb = order.shipment?.awb_number;
        if (!awb) {
          return NextResponse.json({ error: "No AWB number assigned to this order." }, { status: 400 });
        }
        const track = await fetchDelhiveryTracking(awb);
        if (!track) {
          return NextResponse.json({ error: "No tracking data returned from Delhivery." }, { status: 404 });
        }

        await updateShipmentRecord(order.id, {
          courier_status: track.courierStatus,
          estimated_delivery: track.estimatedDelivery,
          tracking_events: track.events,
          delhivery_response: track.raw,
        });

        return NextResponse.json({ success: true, tracking: track });
      }

      if (body.action === "cancel_delhivery") {
        if (!isDelhiveryConfigured()) {
          return NextResponse.json(
            { configured: false, error: "Delhivery API token is not configured." },
            { status: 503 }
          );
        }
        const awb = order.shipment?.awb_number;
        if (!awb) {
          return NextResponse.json({ error: "No AWB number to cancel." }, { status: 400 });
        }
        await cancelDelhiveryShipment(awb);
        await updateShipmentRecord(order.id, {
          shipment_status: "Cancelled",
          courier_status: "Cancelled",
        });
        await updateOrderAdmin(order.id, {
          delivery_status: "Cancelled",
          order_status: "Cancelled",
        });
        await writeAuditLog({
          actor_type: "admin",
          actor_id: session.userId,
          actor_email: session.email,
          action: "DELHIVERY_SHIPMENT_CANCELLED",
          resource_type: "shipment",
          resource_id: awb,
        });
        return NextResponse.json({ success: true });
      }

      // Manual fallback delivery management
      await updateShipmentRecord(order.id, {
        courier_partner: "DELHIVERY",
        awb_number: body.manualAwbNumber || order.shipment?.awb_number || null,
        shipment_status: body.manualStatus || "Manual Dispatch Updated",
        courier_status: body.manualStatus || order.shipment?.courier_status || null,
        estimated_delivery: body.manualEstimatedDelivery || order.shipment?.estimated_delivery || null,
        tracking_url: body.manualAwbNumber
          ? `https://www.delhivery.com/track/package/${body.manualAwbNumber}`
          : order.shipment?.tracking_url ?? null,
        is_manual_fallback: true,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "DELIVERY_MANUAL_UPDATED",
        resource_type: "shipment",
        resource_id: order.order_number,
        details: { awb: body.manualAwbNumber, status: body.manualStatus },
      });

      return NextResponse.json({ success: true });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Delivery action failed." },
        { status: 400 }
      );
    }
  });
}
