"use client";

import React, { useEffect, useState } from "react";
import type { IntegrationStatus, Order } from "@/lib/types";

export default function AdminDeliveryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [manualEdits, setManualEdits] = useState<
    Record<string, { awb: string; status: string; eta: string }>
  >({});

  const load = async () => {
    setLoading(true);
    try {
      const [oRes, cRes] = await Promise.all([
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/admin/api-config", { cache: "no-store" }),
      ]);
      if (oRes.ok) {
        const od = (await oRes.json()) as { orders: Order[] };
        setOrders(od.orders);
        const init: Record<string, { awb: string; status: string; eta: string }> = {};
        od.orders.forEach((o) => {
          init[o.id] = {
            awb: o.shipment?.awb_number ?? "",
            status: o.shipment?.courier_status ?? "Manifested",
            eta: o.shipment?.estimated_delivery ?? "",
          };
        });
        setManualEdits(init);
      }
      if (cRes.ok) {
        const cd = (await cRes.json()) as { integrations: IntegrationStatus };
        setIntegrations(cd.integrations);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const runAction = async (
    orderId: string,
    action: "create_delhivery" | "sync_tracking" | "cancel_delhivery" | "manual_update"
  ) => {
    setMsg(null);
    setErr(null);
    const edit = manualEdits[orderId];
    const res = await fetch("/api/admin/delivery/shipment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        action,
        manualAwbNumber: edit?.awb,
        manualStatus: edit?.status,
        manualEstimatedDelivery: edit?.eta,
      }),
    });
    const d = (await res.json()) as { error?: string; awbNumber?: string };
    if (!res.ok) {
      setErr(d.error || "Delivery operation failed.");
    } else {
      setMsg(
        action === "create_delhivery"
          ? `Delhivery shipment created. AWB: ${d.awbNumber}`
          : "Delivery record updated."
      );
      await load();
    }
  };

  const delhiveryReady = integrations?.delhivery.configured ?? false;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Official Courier Partner — DELHIVERY
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
          Delivery &amp; Shipments
        </h1>
      </div>

      {!delhiveryReady && (
        <div className="border border-[#C5A46D] bg-[#F5EBDD] p-4 text-xs text-[#21102F]">
          <p className="font-semibold uppercase tracking-[0.18em] text-[#35134F]">
            Delhivery API Token Not Configured
          </p>
          <p className="mt-1">
            Automated Delhivery shipment creation is disabled until <code>DELHIVERY_API_TOKEN</code>{" "}
            and <code>DELHIVERY_PICKUP_LOCATION</code> are set. Manual delivery fallback is active
            below so you can record AWB numbers and dispatch status without simulating API calls.
          </p>
        </div>
      )}

      {msg && <p className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</p>}
      {err && <p className="border border-[#8A2C2C] p-3 text-xs text-[#8A2C2C]">{err}</p>}

      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading shipments...</p>
      ) : orders.length === 0 ? (
        <div className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-10 text-center text-xs text-[#5C5363]">
          No orders available for dispatch yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const edit = manualEdits[o.id] ?? { awb: "", status: "", eta: "" };
            return (
              <div
                key={o.id}
                className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-5 text-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C5A46D]/30 pb-3">
                  <div>
                    <p className="font-serif-editorial text-xl text-[#21102F]">
                      {o.order_number} — {o.customer_name}
                    </p>
                    <p className="text-[#5C5363]">
                      {o.shipping_house}, {o.shipping_street}, {o.shipping_city},{" "}
                      {o.shipping_state} — {o.shipping_pin_code} · Tel: {o.customer_mobile}
                    </p>
                  </div>
                  <div className="text-right">
                    <p>Courier Status: <strong>{o.shipment?.courier_status ?? "Pending"}</strong></p>
                    <p>AWB: <strong>{o.shipment?.awb_number ?? "None"}</strong></p>
                    <p>Shipment: {o.shipment?.shipment_status ?? "Pending Creation"}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!delhiveryReady}
                    onClick={() => runAction(o.id, "create_delhivery")}
                    className="border border-[#35134F] bg-[#35134F] px-4 py-2 text-[10px] uppercase tracking-wider text-[#FFFDF8] disabled:opacity-45"
                  >
                    Create Delhivery Shipment
                  </button>
                  <button
                    type="button"
                    disabled={!delhiveryReady || !o.shipment?.awb_number}
                    onClick={() => runAction(o.id, "sync_tracking")}
                    className="border border-[#35134F] px-4 py-2 text-[10px] uppercase tracking-wider text-[#35134F] disabled:opacity-45"
                  >
                    Sync Tracking
                  </button>
                  <button
                    type="button"
                    disabled={!delhiveryReady || !o.shipment?.awb_number}
                    onClick={() => runAction(o.id, "cancel_delhivery")}
                    className="border border-[#8A2C2C] px-4 py-2 text-[10px] uppercase tracking-wider text-[#8A2C2C] disabled:opacity-45"
                  >
                    Cancel Shipment
                  </button>
                </div>

                {/* Manual Fallback Form */}
                <div className="grid grid-cols-1 gap-3 border border-[#C5A46D]/35 bg-[#F5EBDD]/40 p-3 sm:grid-cols-4">
                  <input
                    type="text"
                    value={edit.awb}
                    onChange={(e) =>
                      setManualEdits((prev) => ({
                        ...prev,
                        [o.id]: { ...edit, awb: e.target.value },
                      }))
                    }
                    placeholder="Manual Delhivery AWB"
                    className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-1.5"
                  />
                  <input
                    type="text"
                    value={edit.status}
                    onChange={(e) =>
                      setManualEdits((prev) => ({
                        ...prev,
                        [o.id]: { ...edit, status: e.target.value },
                      }))
                    }
                    placeholder="Manual Status"
                    className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-1.5"
                  />
                  <input
                    type="date"
                    value={edit.eta}
                    onChange={(e) =>
                      setManualEdits((prev) => ({
                        ...prev,
                        [o.id]: { ...edit, eta: e.target.value },
                      }))
                    }
                    className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => runAction(o.id, "manual_update")}
                    className="border border-[#35134F] bg-[#FFFDF8] px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
                  >
                    Save Manual Fallback
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
