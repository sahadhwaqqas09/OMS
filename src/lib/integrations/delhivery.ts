import { envConfig, isDelhiveryConfigured } from "@/lib/env";

function getDelhiveryBaseUrl(): string {
  return envConfig.delhiveryEnv === "production"
    ? "https://track.delhivery.com"
    : "https://staging-express.delhivery.com";
}

export interface ServiceabilityResult {
  configured: boolean;
  serviceable: boolean;
  pinCode: string;
  city?: string;
  state?: string;
  codAvailable?: boolean;
  prepaidAvailable?: boolean;
  estimatedDays?: string;
  shippingFeeInr?: number;
  message: string;
}

export async function checkDelhiveryServiceability(pinCode: string): Promise<ServiceabilityResult> {
  if (!/^[0-9]{6}$/.test(pinCode)) {
    return {
      configured: isDelhiveryConfigured(),
      serviceable: false,
      pinCode,
      message: "Please enter a valid 6-digit Indian PIN code.",
    };
  }

  if (!isDelhiveryConfigured()) {
    return {
      configured: false,
      serviceable: false,
      pinCode,
      message:
        "Delhivery API credentials are not configured yet. Real-time PIN code serviceability and courier charge calculation will activate once DELHIVERY_API_TOKEN is configured.",
    };
  }

  const baseUrl = getDelhiveryBaseUrl();
  const res = await fetch(`${baseUrl}/c/api/pin-codes/json/?filter_codes=${pinCode}`, {
    headers: {
      Authorization: `Token ${envConfig.delhiveryToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Delhivery serviceability lookup failed (${res.status})`);
  }

  const data = (await res.json()) as {
    delivery_codes?: Array<{
      postal_code?: {
        pin?: number;
        city?: string;
        state_code?: string;
        cod?: string;
        pre_paid?: string;
        is_oda?: string;
      };
    }>;
  };

  const entry = data.delivery_codes?.[0]?.postal_code;
  if (!entry) {
    return {
      configured: true,
      serviceable: false,
      pinCode,
      message: `PIN code ${pinCode} is currently not serviceable by Delhivery.`,
    };
  }

  let shippingFeeInr: number | undefined;
  if (envConfig.delhiveryOriginPin) {
    try {
      const rateUrl = `${baseUrl}/api/kinko/v1/invoice/charges/.json?md=S&ss=Delivered&d_pin=${pinCode}&o_pin=${envConfig.delhiveryOriginPin}&cgm=350&pt=Pre-paid`;
      const rateRes = await fetch(rateUrl, {
        headers: {
          Authorization: `Token ${envConfig.delhiveryToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });
      if (rateRes.ok) {
        const rateJson = (await rateRes.json()) as Array<{ total_amount?: number }>;
        if (rateJson?.[0]?.total_amount) {
          shippingFeeInr = Math.ceil(Number(rateJson[0].total_amount));
        }
      }
    } catch {
      // Fallback to store default shipping fee if rate endpoint isn't enabled on token
    }
  }

  return {
    configured: true,
    serviceable: true,
    pinCode,
    city: entry.city,
    state: entry.state_code,
    codAvailable: entry.cod === "Y",
    prepaidAvailable: entry.pre_paid === "Y",
    estimatedDays: entry.is_oda === "Y" ? "5–7 business days" : "2–4 business days",
    shippingFeeInr,
    message: `Delivery available to ${entry.city ?? pinCode}${entry.state_code ? `, ${entry.state_code}` : ""} via Delhivery.`,
  };
}

export async function createDelhiveryShipment(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  pinCode: string;
  city: string;
  state: string;
  totalAmountInr: number;
  itemsSummary: string;
  quantity: number;
  isCod?: boolean;
}) {
  if (!isDelhiveryConfigured()) {
    throw new Error("DELHIVERY_NOT_CONFIGURED");
  }
  if (!envConfig.delhiveryPickupLocation) {
    throw new Error("DELHIVERY_PICKUP_LOCATION_MISSING");
  }

  const baseUrl = getDelhiveryBaseUrl();
  const payload = {
    shipments: [
      {
        name: params.customerName,
        add: params.address,
        pin: params.pinCode,
        city: params.city,
        state: params.state,
        country: "India",
        phone: params.customerPhone,
        order: params.orderNumber,
        payment_mode: params.isCod ? "COD" : "Prepaid",
        return_pin: envConfig.delhiveryOriginPin ?? "",
        products_desc: params.itemsSummary,
        cod_amount: params.isCod ? String(params.totalAmountInr) : "0",
        total_amount: String(params.totalAmountInr),
        quantity: String(params.quantity),
        weight: "350",
        shipping_mode: "Surface",
      },
    ],
    pickup_location: {
      name: envConfig.delhiveryPickupLocation,
    },
  };

  const formBody = new URLSearchParams({
    format: "json",
    data: JSON.stringify(payload),
  });

  const res = await fetch(`${baseUrl}/api/cmu/create.json`, {
    method: "POST",
    headers: {
      Authorization: `Token ${envConfig.delhiveryToken}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: formBody.toString(),
  });

  const json = (await res.json()) as {
    success?: boolean;
    packages?: Array<{ waybill?: string; status?: string; remarks?: string[] }>;
    rmk?: string;
  };

  if (!res.ok || !json.success || !json.packages?.[0]?.waybill) {
    throw new Error(json.rmk || json.packages?.[0]?.remarks?.join(", ") || "Delhivery shipment creation failed");
  }

  const waybill = json.packages[0].waybill;
  return {
    awbNumber: waybill,
    status: json.packages[0].status ?? "Manifested",
    trackingUrl: `https://www.delhivery.com/track/package/${waybill}`,
    raw: json,
  };
}

export async function fetchDelhiveryTracking(awbNumber: string) {
  if (!isDelhiveryConfigured()) {
    throw new Error("DELHIVERY_NOT_CONFIGURED");
  }
  const baseUrl = getDelhiveryBaseUrl();
  const res = await fetch(`${baseUrl}/api/v1/packages/json/?waybill=${encodeURIComponent(awbNumber)}`, {
    headers: {
      Authorization: `Token ${envConfig.delhiveryToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Delhivery tracking failed (${res.status})`);
  }

  const json = (await res.json()) as {
    ShipmentData?: Array<{
      Shipment?: {
        Status?: { Status?: string; StatusLocation?: string; StatusDateTime?: string; Instructions?: string };
        ExpectedDeliveryDate?: string;
        Scans?: Array<{
          ScanDetail?: {
            ScanDateTime?: string;
            Scan?: string;
            ScannedLocation?: string;
            Instructions?: string;
          };
        }>;
      };
    }>;
  };

  const shipment = json.ShipmentData?.[0]?.Shipment;
  if (!shipment) {
    return null;
  }

  const events = (shipment.Scans ?? []).map((s) => ({
    timestamp: s.ScanDetail?.ScanDateTime ?? "",
    status: s.ScanDetail?.Scan ?? "",
    location: s.ScanDetail?.ScannedLocation ?? "",
    instructions: s.ScanDetail?.Instructions ?? "",
  }));

  return {
    courierStatus: shipment.Status?.Status ?? "In Transit",
    estimatedDelivery: shipment.ExpectedDeliveryDate ? shipment.ExpectedDeliveryDate.slice(0, 10) : null,
    events,
    raw: json,
  };
}

export async function cancelDelhiveryShipment(awbNumber: string) {
  if (!isDelhiveryConfigured()) {
    throw new Error("DELHIVERY_NOT_CONFIGURED");
  }
  const baseUrl = getDelhiveryBaseUrl();
  const res = await fetch(`${baseUrl}/api/p/edit`, {
    method: "POST",
    headers: {
      Authorization: `Token ${envConfig.delhiveryToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      waybill: awbNumber,
      cancellation: "true",
    }),
  });

  if (!res.ok) {
    throw new Error(`Delhivery cancellation failed (${res.status})`);
  }
  return res.json();
}
