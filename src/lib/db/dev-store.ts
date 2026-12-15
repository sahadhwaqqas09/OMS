import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AdminUser,
  AuditLog,
  Discount,
  Order,
  OrderItem,
  PaymentRecord,
  Product,
  ProductCategory,
  ProductImage,
  ProductVolume,
  ReceiptDeliveryRecord,
  ShipmentRecord,
  StoreSettings,
} from "@/lib/types";

export interface DevCartRecord {
  id: string;
  session_token: string;
  discount_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface DevCartItemRecord {
  id: string;
  cart_id: string;
  product_id: string;
  volume_id: string;
  quantity: number;
  unit_price_inr: number;
  created_at: string;
  updated_at: string;
}

export interface DevVerificationRecord {
  id: string;
  admin_user_id: string;
  channel: "sms" | "email";
  destination_masked: string;
  otp_hash: string;
  salt: string;
  pending_payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
  status: "pending" | "verified" | "expired" | "failed" | "locked";
  expires_at: string;
  last_sent_at: string;
  verified_at: string | null;
  created_at: string;
}

export interface DevCustomerRecord {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  whatsapp_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface DevStoreData {
  categories: ProductCategory[];
  products: Omit<Product, "images" | "volumes" | "category">[];
  productImages: ProductImage[];
  productVolumes: ProductVolume[];
  customers: DevCustomerRecord[];
  discounts: Discount[];
  carts: DevCartRecord[];
  cartItems: DevCartItemRecord[];
  orders: Omit<Order, "items" | "payment" | "shipment" | "receipt_deliveries">[];
  orderItems: OrderItem[];
  payments: PaymentRecord[];
  shipments: ShipmentRecord[];
  receiptDeliveries: ReceiptDeliveryRecord[];
  adminUsers: AdminUser[];
  storeSettings: StoreSettings;
  ownerVerifications: DevVerificationRecord[];
  auditLogs: AuditLog[];
  newsletterSubscribers: Array<{ id: string; email: string; created_at: string }>;
}

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "oms-dev-data")
  : path.join(process.cwd(), ".dev-data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

let memoryStore: DevStoreData | null = null;

function createInitialData(): DevStoreData {
  const now = new Date().toISOString();

  const catWoodyId = crypto.randomUUID();
  const catAmberId = crypto.randomUUID();
  const catAquaticId = crypto.randomUUID();
  const catOrientalId = crypto.randomUUID();
  const catCitrusId = crypto.randomUUID();
  const catFloralId = crypto.randomUUID();
  const catFreshId = crypto.randomUUID();
  const catGourmandId = crypto.randomUUID();

  const categories: ProductCategory[] = [
    {
      id: catWoodyId,
      name: "Royal Oud & Woods",
      slug: "royal-oud-woods",
      fragrance_family: "Woody",
      description: "Architectural cedar, aged agarwood, and smoky vetiver compositions.",
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catAmberId,
      name: "Velvet Amber",
      slug: "velvet-amber",
      fragrance_family: "Amber",
      description: "Resinous labdanum, warm benzoin, and golden ambergris accords.",
      display_order: 2,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catAquaticId,
      name: "Azure & Mineral",
      slug: "azure-mineral",
      fragrance_family: "Aquatic",
      description: "Crisp coastal bergamot, mineral sea salt, and cool slate.",
      display_order: 3,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catOrientalId,
      name: "Nocturne Oriental",
      slug: "nocturne-oriental",
      fragrance_family: "Oriental",
      description: "Spiced saffron, dark iris, and nocturnal incense.",
      display_order: 4,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catCitrusId,
      name: "Botanical Citrus",
      slug: "botanical-citrus",
      fragrance_family: "Citrus",
      description: "Sun-warmed Calabrian bergamot, bitter neroli, and petitgrain.",
      display_order: 5,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catFloralId,
      name: "Atelier Florals",
      slug: "atelier-florals",
      fragrance_family: "Floral",
      description: "Velvet Damask rose, Tuscan orris butter, and night-blooming jasmine.",
      display_order: 6,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catFreshId,
      name: "Crisp Fresh",
      slug: "crisp-fresh",
      fragrance_family: "Fresh",
      description: "White tea, crushed cardamom, and clean linen musk.",
      display_order: 7,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: catGourmandId,
      name: "Reserve Gourmand",
      slug: "reserve-gourmand",
      fragrance_family: "Gourmand",
      description: "Roasted tonka bean, dark cacao husk, and Madagascar bourbon vanilla.",
      display_order: 8,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const productSpecs = [
    {
      name: "Sovereign Oud Reserve",
      slug: "sovereign-oud-reserve",
      category_id: catWoodyId,
      fragrance_family: "Woody" as const,
      short_description: "Smoked agarwood and Atlas cedarwood layered over dark leather and black pepper.",
      description:
        "Composed in small numbered batches, Sovereign Oud Reserve opens with dry Tellicherry black pepper and crushed cardamom before settling into heartwood of Atlas cedar and vintage Assam agarwood. An unmistakable presence crafted for evening wear.",
      top_notes: ["Black Pepper", "Cardamom", "Bergamot Zest"],
      heart_notes: ["Assam Agarwood", "Atlas Cedarwood", "Clary Sage"],
      base_notes: ["Smoked Leather", "Haitian Vetiver", "Labdanum"],
      concentration: "Extrait de Parfum",
      is_featured: true,
      is_best_seller: true,
      is_new_arrival: false,
      popularity_score: 98,
      image: "/images/royal-oud-signature.jpg",
      prices: [2800, 4400, 7200],
    },
    {
      name: "Velvet Amber Elixir",
      slug: "velvet-amber-elixir",
      category_id: catAmberId,
      fragrance_family: "Amber" as const,
      short_description: "Molten golden labdanum, Siam benzoin, and spiced saffron on warm sandalwood.",
      description:
        "Velvet Amber Elixir captures the stillness of twilight in rich resinous warmth. Kashmiri saffron threads ignite over honeyed benzoin tears and aged Mysore sandalwood, leaving a deeply enveloping trail.",
      top_notes: ["Kashmiri Saffron", "Bitter Orange", "Pink Pepper"],
      heart_notes: ["Golden Labdanum", "Turkish Rose", "Myrrh"],
      base_notes: ["Siam Benzoin", "Mysore Sandalwood", "Ambergris Accord"],
      concentration: "Extrait de Parfum",
      is_featured: true,
      is_best_seller: true,
      is_new_arrival: false,
      popularity_score: 95,
      image: "/images/velvet-amber-elixir.jpg",
      prices: [2500, 4000, 6500],
    },
    {
      name: "Azure Obsidian Mist",
      slug: "azure-obsidian-mist",
      category_id: catAquaticId,
      fragrance_family: "Aquatic" as const,
      short_description: "Cool mineral sea spray, Calabrian bergamot, and white driftwood.",
      description:
        "Architectural freshness distilled without sweetness. Azure Obsidian Mist contrasts crisp Atlantic mineral salt and cold juniper berry with sun-bleached driftwood and clean ambroxan.",
      top_notes: ["Calabrian Bergamot", "Juniper Berry", "Sea Salt"],
      heart_notes: ["Cypress Leaf", "Blue Rosemary", "Mineral Slate"],
      base_notes: ["White Driftwood", "Ambroxan", "Oakmoss"],
      concentration: "Eau de Parfum Intense",
      is_featured: true,
      is_best_seller: false,
      is_new_arrival: true,
      popularity_score: 89,
      image: "/images/azure-obsidian-mist.jpg",
      prices: [2200, 3600, 5800],
    },
    {
      name: "Nocturne Iris Absolu",
      slug: "nocturne-iris-absolu",
      category_id: catOrientalId,
      fragrance_family: "Oriental" as const,
      short_description: "Powdery Florentine orris butter, dark plum, and smoky frankincense.",
      description:
        "A study in chiaroscuro. Aged Tuscan iris rhizomes meet velvety dark plum and Somalian olibanum resin, finished with a dry veil of suede and roasted tonka.",
      top_notes: ["Dark Plum", "Elemi Resin", "Coriander Seed"],
      heart_notes: ["Florentine Orris Butter", "Night Jasmine", "Somalian Incense"],
      base_notes: ["Black Suede", "Roasted Tonka", "Patchouli Heart"],
      concentration: "Extrait de Parfum",
      is_featured: true,
      is_best_seller: true,
      is_new_arrival: true,
      popularity_score: 92,
      image: "/images/nocturne-iris-absolu.jpg",
      prices: [2600, 4200, 6800],
    },
    {
      name: "Bergamot Royale",
      slug: "bergamot-royale",
      category_id: catCitrusId,
      fragrance_family: "Citrus" as const,
      short_description: "First-press Reggio bergamot, Tunisian neroli, and crisp green vetiver.",
      description:
        "Luminous and composed, Bergamot Royale celebrates bright Mediterranean citrus rind anchored by neroli blossom and dry bourbon vetiver for enduring daytime poise.",
      top_notes: ["Reggio Bergamot", "Mandarin Petitgrain", "Yuzu Peel"],
      heart_notes: ["Tunisian Neroli", "White Ginger", "Green Fig Leaf"],
      base_notes: ["Bourbon Vetiver", "White Cedar", "Skin Musk"],
      concentration: "Eau de Parfum",
      is_featured: false,
      is_best_seller: true,
      is_new_arrival: false,
      popularity_score: 86,
      image: "/images/azure-obsidian-mist.jpg",
      prices: [2100, 3400, 5400],
    },
    {
      name: "Damask Velvet Rose",
      slug: "damask-velvet-rose",
      category_id: catFloralId,
      fragrance_family: "Floral" as const,
      short_description: "Spiced Damask rose petals, dark clove bud, and cashmere woods.",
      description:
        "Far from delicate, Damask Velvet Rose presents the thorn and the velvet petal together—steeped in clove, pink peppercorn, and rich guaiac wood.",
      top_notes: ["Pink Peppercorn", "Clove Bud", "Red Mandarin"],
      heart_notes: ["Damask Rose", "Geranium Bourbon", "Violet Leaf"],
      base_notes: ["Guaiac Wood", "Cashmere Musk", "Patchouli"],
      concentration: "Extrait de Parfum",
      is_featured: false,
      is_best_seller: false,
      is_new_arrival: true,
      popularity_score: 84,
      image: "/images/nocturne-iris-absolu.jpg",
      prices: [2400, 3900, 6200],
    },
    {
      name: "Silver Cardamom Fresh",
      slug: "silver-cardamom-fresh",
      category_id: catFreshId,
      fragrance_family: "Fresh" as const,
      short_description: "Crushed green cardamom, silver sage, and iced white tea.",
      description:
        "Tailored minimalism in liquid form. Crisp green cardamom pods and silver clary sage glide over steamed white tea leaves and translucent cedar.",
      top_notes: ["Green Cardamom", "Crushed Mint", "Lemon Verbena"],
      heart_notes: ["White Tea", "Silver Sage", "Lavender"],
      base_notes: ["Virginia Cedar", "Clean Musk", "Vetiver Root"],
      concentration: "Eau de Parfum",
      is_featured: false,
      is_best_seller: false,
      is_new_arrival: true,
      popularity_score: 80,
      image: "/images/royal-oud-signature.jpg",
      prices: [2000, 3200, 5100],
    },
    {
      name: "Noir Tonka Cacao",
      slug: "noir-tonka-cacao",
      category_id: catGourmandId,
      fragrance_family: "Gourmand" as const,
      short_description: "Bitter roasted cacao nibs, smoky vanilla pod, and Venezuelan tonka.",
      description:
        "A refined gourmand stripped of cloying sugar. Dark roasted cacao husk and dry tobacco leaf melt into smoked Madagascar vanilla and toasted tonka bean.",
      top_notes: ["Roasted Coffee", "Bitter Almond", "Nutmeg"],
      heart_notes: ["Dark Cacao Nib", "Tobacco Leaf", "Cinnamon Bark"],
      base_notes: ["Venezuelan Tonka", "Smoked Vanilla Pod", "Sandalwood"],
      concentration: "Extrait de Parfum",
      is_featured: false,
      is_best_seller: true,
      is_new_arrival: false,
      popularity_score: 90,
      image: "/images/velvet-amber-elixir.jpg",
      prices: [2500, 4100, 6600],
    },
  ];

  const products: DevStoreData["products"] = [];
  const productImages: ProductImage[] = [];
  const productVolumes: ProductVolume[] = [];

  for (const spec of productSpecs) {
    const productId = crypto.randomUUID();
    products.push({
      id: productId,
      name: spec.name,
      slug: spec.slug,
      brand: "ONE MAN SHOW PERFUMES",
      category_id: spec.category_id,
      fragrance_family: spec.fragrance_family,
      short_description: spec.short_description,
      description: spec.description,
      top_notes: spec.top_notes,
      heart_notes: spec.heart_notes,
      base_notes: spec.base_notes,
      concentration: spec.concentration,
      is_featured: spec.is_featured,
      is_best_seller: spec.is_best_seller,
      is_new_arrival: spec.is_new_arrival,
      is_published: true,
      popularity_score: spec.popularity_score,
      created_at: now,
      updated_at: now,
    });

    productImages.push({
      id: crypto.randomUUID(),
      product_id: productId,
      image_url: spec.image,
      storage_path: null,
      alt_text: `${spec.name} by ONE MAN SHOW PERFUMES`,
      is_primary: true,
      sort_order: 0,
      created_at: now,
    });

    const mls = [30, 50, 100];
    mls.forEach((ml, idx) => {
      productVolumes.push({
        id: crypto.randomUUID(),
        product_id: productId,
        volume_ml: ml,
        volume_label: `${ml} ml`,
        price_inr: spec.prices[idx],
        sku: `OMS-${spec.slug.slice(0, 6).toUpperCase().replace(/-/g, "")}-${ml}ML`,
        stock_quantity: ml === 100 ? 12 : ml === 50 ? 18 : 24,
        is_available: true,
        sort_order: idx + 1,
        created_at: now,
        updated_at: now,
      });
    });
  }

  return {
    categories,
    products,
    productImages,
    productVolumes,
    customers: [],
    discounts: [
      {
        id: crypto.randomUUID(),
        code: "SIGNATURE10",
        description: "10% courtesy privilege on orders above ₹3,000",
        discount_type: "percentage",
        discount_value: 10,
        min_order_amount: 3000,
        max_discount_amount: 1500,
        usage_limit: null,
        used_count: 0,
        is_active: true,
        valid_from: now,
        valid_until: null,
      },
    ],
    carts: [],
    cartItems: [],
    orders: [],
    orderItems: [],
    payments: [],
    shipments: [],
    receiptDeliveries: [],
    adminUsers: [],
    storeSettings: {
      id: crypto.randomUUID(),
      store_name: "ONE MAN SHOW PERFUMES",
      business_address: "Suite 14, Heritage Arcade, Linking Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      pin_code: "400050",
      contact_mobile: "+91 98200 00100",
      whatsapp_number: "+91 98200 00100",
      contact_email: "concierge@onemanshowperfumes.com",
      support_info: "Private fragrance consultations and order concierge available Monday through Saturday.",
      business_hours: "Monday – Saturday, 10:00 AM – 7:30 PM IST",
      google_maps_link: "https://maps.google.com/?q=Bandra+West+Mumbai+400050",
      instagram_url: "https://instagram.com/onemanshowperfumes",
      facebook_url: "https://facebook.com/onemanshowperfumes",
      twitter_url: "https://x.com/onemanshowscent",
      verified_owner_mobile: "",
      verified_owner_email: "",
      hero_headline: "SCENT IS YOUR SIGNATURE.",
      hero_subheadline: "Discover fragrances that leave an impression long after you've left the room.",
      standard_delivery_fee_inr: 150,
      free_shipping_threshold_inr: 4500,
      updated_at: now,
    },
    ownerVerifications: [],
    auditLogs: [],
    newsletterSubscribers: [],
  };
}

export function readDevStore(): DevStoreData {
  if (memoryStore && IS_SERVERLESS) {
    return memoryStore;
  }
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const initial = memoryStore ?? createInitialData();
      memoryStore = initial;
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), "utf8");
      } catch {
        // Ignore write errors on read-only serverless filesystems; memoryStore holds state
      }
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as DevStoreData;
    memoryStore = parsed;
    return parsed;
  } catch {
    if (!memoryStore) memoryStore = createInitialData();
    return memoryStore;
  }
}

export function writeDevStore(data: DevStoreData): void {
  memoryStore = data;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Ignore write errors on read-only serverless filesystems
  }
}
