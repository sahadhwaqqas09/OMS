export type FragranceFamily =
  | "Woody"
  | "Fresh"
  | "Aquatic"
  | "Oriental"
  | "Floral"
  | "Citrus"
  | "Amber"
  | "Gourmand";

export const FRAGRANCE_FAMILIES: FragranceFamily[] = [
  "Woody",
  "Fresh",
  "Aquatic",
  "Oriental",
  "Floral",
  "Citrus",
  "Amber",
  "Gourmand",
];

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  fragrance_family: string | null;
  description: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path: string | null;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
}

export interface ProductVolume {
  id: string;
  product_id: string;
  volume_ml: number;
  volume_label: string;
  price_inr: number;
  sku: string;
  stock_quantity: number;
  is_available: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category_id: string | null;
  fragrance_family: FragranceFamily;
  short_description: string;
  description: string;
  top_notes: string[];
  heart_notes: string[];
  base_notes: string[];
  concentration: string;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_published: boolean;
  popularity_score: number;
  created_at: string;
  updated_at: string;
  images: ProductImage[];
  volumes: ProductVolume[];
  category?: ProductCategory | null;
}

export interface CartItemWithDetails {
  id: string;
  cart_id: string;
  product_id: string;
  volume_id: string;
  quantity: number;
  unit_price_inr: number;
  product_name: string;
  product_slug: string;
  product_brand: string;
  product_image: string;
  volume_ml: number;
  volume_label: string;
  sku: string;
  stock_quantity: number;
  is_available: boolean;
  line_total_inr: number;
}

export interface CartDiscountNotice {
  code: string;
  min_order_amount: number;
  remaining_inr: number;
  discount_label: string;
}

export interface CartSummary {
  id: string;
  discount_code: string | null;
  items: CartItemWithDetails[];
  subtotal_inr: number;
  discount_amount_inr: number;
  delivery_fee_inr: number;
  total_amount_inr: number;
  free_shipping_threshold_inr: number;
  discount_notice?: CartDiscountNotice | null;
}

export type PaymentStatus = "Payment Pending" | "Paid" | "Failed" | "Refunded";

export type DeliveryStatus =
  | "Order Placed"
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export type OrderStatus =
  | "Payment Pending"
  | "Paid"
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled"
  | "Refunded";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  volume_id: string | null;
  product_name: string;
  product_brand: string;
  volume_label: string;
  volume_ml: number;
  sku: string;
  quantity: number;
  unit_price_inr: number;
  line_total_inr: number;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  gateway: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_signature: string | null;
  amount_inr: number;
  currency: string;
  method: string | null;
  status: "created" | "authorized" | "captured" | "failed" | "refunded" | "abandoned";
  error_description: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface ShipmentRecord {
  id: string;
  order_id: string;
  courier_partner: string;
  awb_number: string | null;
  shipment_status: string;
  courier_status: string | null;
  estimated_delivery: string | null;
  tracking_url: string | null;
  tracking_events: Array<{
    timestamp: string;
    status: string;
    location: string;
    instructions?: string;
  }>;
  is_manual_fallback: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReceiptDeliveryRecord {
  id: string;
  order_id: string;
  channel: "WhatsApp" | "Email" | "Downloaded" | "Skipped";
  destination: string | null;
  status: "sent" | "failed" | "not_configured" | "downloaded" | "skipped";
  provider_message_id: string | null;
  error_message: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
  shipping_house: string;
  shipping_street: string;
  shipping_area: string;
  shipping_city: string;
  shipping_state: string;
  shipping_pin_code: string;
  shipping_landmark: string | null;
  delivery_instructions: string | null;
  subtotal_inr: number;
  delivery_fee_inr: number;
  discount_code: string | null;
  discount_amount_inr: number;
  total_amount_inr: number;
  payment_status: PaymentStatus;
  delivery_status: DeliveryStatus;
  order_status: OrderStatus;
  receipt_preference: "WhatsApp" | "Email" | "Downloaded" | "Skipped" | null;
  receipt_delivery_status: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  payment?: PaymentRecord | null;
  shipment?: ShipmentRecord | null;
  receipt_deliveries?: ReceiptDeliveryRecord[];
}

export interface StoreSettings {
  id: string;
  store_name: string;
  business_address: string;
  city: string;
  state: string;
  pin_code: string;
  contact_mobile: string;
  whatsapp_number: string;
  contact_email: string;
  support_info: string;
  business_hours: string;
  google_maps_link: string;
  instagram_url: string;
  facebook_url: string;
  twitter_url: string;
  verified_owner_mobile: string;
  verified_owner_email: string;
  hero_headline: string;
  hero_subheadline: string;
  standard_delivery_fee_inr: number;
  free_shipping_threshold_inr: number;
  updated_at: string;
}

export interface Discount {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_until: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  full_name: string;
  password_hash: string;
  role: "owner" | "manager";
  is_active: boolean;
  reset_token_hash: string | null;
  reset_token_expires_at: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_type: "admin" | "system" | "customer" | "webhook";
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface IntegrationStatus {
  supabase: {
    configured: boolean;
    storageBucket: string;
    mode: "live" | "safe_development_mode";
  };
  razorpay: {
    configured: boolean;
    mode: "test" | "live" | "unconfigured";
    webhookConfigured: boolean;
  };
  delhivery: {
    configured: boolean;
    env: "staging" | "production";
    pickupLocationConfigured: boolean;
  };
  otp: {
    configured: boolean;
    provider: string | null;
    expirySeconds: number;
    resendCooldownSeconds: number;
    maxAttempts: number;
  };
  email: {
    configured: boolean;
    provider: string | null;
    fromAddress: string | null;
  };
  whatsapp: {
    configured: boolean;
    apiVersion: string;
  };
}
