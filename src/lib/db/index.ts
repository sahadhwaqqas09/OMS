import crypto from "node:crypto";
import { envConfig, isSupabaseConfigured } from "@/lib/env";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { readDevStore, writeDevStore, type DevVerificationRecord } from "./dev-store";
import type {
  AdminUser,
  AuditLog,
  CartItemWithDetails,
  CartSummary,
  DeliveryStatus,
  Discount,
  FragranceFamily,
  Order,
  OrderItem,
  OrderStatus,
  PaymentRecord,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductImage,
  ProductVolume,
  ReceiptDeliveryRecord,
  ShipmentRecord,
  StoreSettings,
} from "@/lib/types";

// ==============================================================================
// PRODUCT & CATALOGUE QUERIES
// ==============================================================================

export interface ProductFilterOptions {
  includeUnpublished?: boolean;
  family?: string;
  brand?: string;
  search?: string;
  volumeMl?: number;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  featured?: boolean;
  sort?: "price_asc" | "price_desc" | "newest" | "popularity";
}

function hydrateDevProducts(
  store: ReturnType<typeof readDevStore>,
  options: ProductFilterOptions = {}
): Product[] {
  const catMap = new Map(store.categories.map((c) => [c.id, c]));
  let list: Product[] = store.products
    .filter((p) => (options.includeUnpublished ? true : p.is_published))
    .map((p) => {
      const images = store.productImages
        .filter((img) => img.product_id === p.id)
        .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
      const volumes = store.productVolumes
        .filter((v) => v.product_id === p.id)
        .sort((a, b) => a.volume_ml - b.volume_ml);
      return {
        ...p,
        images,
        volumes,
        category: p.category_id ? catMap.get(p.category_id) ?? null : null,
      };
    });

  return applyProductFilters(list, options);
}

function applyProductFilters(list: Product[], options: ProductFilterOptions): Product[] {
  let filtered = list;

  if (options.family && options.family !== "All") {
    filtered = filtered.filter((p) => p.fragrance_family.toLowerCase() === options.family!.toLowerCase());
  }
  if (options.brand && options.brand !== "All") {
    filtered = filtered.filter((p) => p.brand.toLowerCase() === options.brand!.toLowerCase());
  }
  if (options.search) {
    const q = options.search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.fragrance_family.toLowerCase().includes(q) ||
        [...p.top_notes, ...p.heart_notes, ...p.base_notes].some((n) => n.toLowerCase().includes(q))
    );
  }
  if (options.volumeMl) {
    filtered = filtered.filter((p) => p.volumes.some((v) => v.volume_ml === options.volumeMl));
  }
  if (options.inStockOnly) {
    filtered = filtered.filter((p) =>
      p.volumes.some((v) => v.is_available && v.stock_quantity > 0)
    );
  }
  if (options.bestSeller) {
    filtered = filtered.filter((p) => p.is_best_seller);
  }
  if (options.newArrival) {
    filtered = filtered.filter((p) => p.is_new_arrival);
  }
  if (options.featured) {
    filtered = filtered.filter((p) => p.is_featured);
  }
  if (options.minPrice !== undefined || options.maxPrice !== undefined) {
    filtered = filtered.filter((p) => {
      if (p.volumes.length === 0) return false;
      const minV = Math.min(...p.volumes.map((v) => Number(v.price_inr)));
      const maxV = Math.max(...p.volumes.map((v) => Number(v.price_inr)));
      if (options.minPrice !== undefined && maxV < options.minPrice) return false;
      if (options.maxPrice !== undefined && minV > options.maxPrice) return false;
      return true;
    });
  }

  const sort = options.sort ?? "popularity";
  filtered.sort((a, b) => {
    const minA = a.volumes.length ? Math.min(...a.volumes.map((v) => Number(v.price_inr))) : 0;
    const minB = b.volumes.length ? Math.min(...b.volumes.map((v) => Number(v.price_inr))) : 0;
    if (sort === "price_asc") return minA - minB;
    if (sort === "price_desc") return minB - minA;
    if (sort === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    return b.popularity_score - a.popularity_score;
  });

  return filtered;
}

export async function listProducts(options: ProductFilterOptions = {}): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return hydrateDevProducts(readDevStore(), options);
  }

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("products")
    .select(
      `*, images:product_images(*), volumes:product_volumes(*), category:product_categories(*)`
    );

  if (!options.includeUnpublished) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const normalized: Product[] = (data ?? []).map((row) => ({
    ...(row as Product),
    images: ((row.images as ProductImage[]) ?? []).sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
    ),
    volumes: ((row.volumes as ProductVolume[]) ?? [])
      .map((v) => ({ ...v, price_inr: Number(v.price_inr) }))
      .sort((a, b) => a.volume_ml - b.volume_ml),
  }));

  return applyProductFilters(normalized, options);
}

export async function getProductBySlug(slug: string, includeUnpublished = false): Promise<Product | null> {
  const products = await listProducts({ includeUnpublished });
  return products.find((p) => p.slug === slug) ?? null;
}

export async function getProductById(id: string): Promise<Product | null> {
  const products = await listProducts({ includeUnpublished: true });
  return products.find((p) => p.id === id) ?? null;
}

export interface UpsertProductInput {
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
  popularity_score?: number;
}

export async function createProduct(
  input: UpsertProductInput,
  initialVolumes: Array<{
    volume_ml: number;
    volume_label?: string;
    price_inr: number;
    sku: string;
    stock_quantity: number;
    is_available: boolean;
  }>,
  initialImages: Array<{ image_url: string; storage_path?: string | null; alt_text?: string; is_primary?: boolean }>
): Promise<Product> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const now = new Date().toISOString();
    const productId = crypto.randomUUID();
    const record = {
      id: productId,
      ...input,
      popularity_score: input.popularity_score ?? 80,
      created_at: now,
      updated_at: now,
    };
    store.products.push(record);

    initialImages.forEach((img, idx) => {
      store.productImages.push({
        id: crypto.randomUUID(),
        product_id: productId,
        image_url: img.image_url,
        storage_path: img.storage_path ?? null,
        alt_text: img.alt_text ?? `${input.name} by ${input.brand}`,
        is_primary: img.is_primary ?? idx === 0,
        sort_order: idx,
        created_at: now,
      });
    });

    initialVolumes.forEach((v, idx) => {
      store.productVolumes.push({
        id: crypto.randomUUID(),
        product_id: productId,
        volume_ml: v.volume_ml,
        volume_label: v.volume_label || `${v.volume_ml} ml`,
        price_inr: v.price_inr,
        sku: v.sku,
        stock_quantity: v.stock_quantity,
        is_available: v.is_available,
        sort_order: idx + 1,
        created_at: now,
        updated_at: now,
      });
    });

    writeDevStore(store);
    return (await getProductById(productId))!;
  }

  const supabase = getSupabaseAdmin();
  const { data: prod, error } = await supabase
    .from("products")
    .insert({
      ...input,
      popularity_score: input.popularity_score ?? 80,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  if (initialImages.length > 0) {
    const { error: imgErr } = await supabase.from("product_images").insert(
      initialImages.map((img, idx) => ({
        product_id: prod.id,
        image_url: img.image_url,
        storage_path: img.storage_path ?? null,
        alt_text: img.alt_text ?? `${input.name} by ${input.brand}`,
        is_primary: img.is_primary ?? idx === 0,
        sort_order: idx,
      }))
    );
    if (imgErr) throw new Error(imgErr.message);
  }

  if (initialVolumes.length > 0) {
    const { data: vols, error: volErr } = await supabase
      .from("product_volumes")
      .insert(
        initialVolumes.map((v, idx) => ({
          product_id: prod.id,
          volume_ml: v.volume_ml,
          volume_label: v.volume_label || `${v.volume_ml} ml`,
          price_inr: v.price_inr,
          sku: v.sku,
          stock_quantity: v.stock_quantity,
          is_available: v.is_available,
          sort_order: idx + 1,
        }))
      )
      .select("*");
    if (volErr) throw new Error(volErr.message);

    if (vols && vols.length > 0) {
      await supabase.from("inventory").insert(
        vols.map((v) => ({
          product_id: prod.id,
          volume_id: v.id,
          stock_quantity: v.stock_quantity,
          low_stock_threshold: 5,
          last_restocked_at: new Date().toISOString(),
        }))
      );
    }
  }

  return (await getProductById(prod.id))!;
}

export async function updateProduct(id: string, patch: Partial<UpsertProductInput>): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.products[idx] = {
      ...store.products[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    };
    writeDevStore(store);
    return getProductById(id);
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("products").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  return getProductById(id);
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const prevLen = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    store.productImages = store.productImages.filter((i) => i.product_id !== id);
    store.productVolumes = store.productVolumes.filter((v) => v.product_id !== id);
    writeDevStore(store);
    return store.products.length < prevLen;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}

export async function addProductImage(params: {
  product_id: string;
  image_url: string;
  storage_path?: string | null;
  alt_text?: string;
  is_primary?: boolean;
}): Promise<ProductImage> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    if (params.is_primary) {
      store.productImages.forEach((img) => {
        if (img.product_id === params.product_id) img.is_primary = false;
      });
    }
    const img: ProductImage = {
      id: crypto.randomUUID(),
      product_id: params.product_id,
      image_url: params.image_url,
      storage_path: params.storage_path ?? null,
      alt_text: params.alt_text ?? "",
      is_primary: Boolean(params.is_primary),
      sort_order: store.productImages.filter((i) => i.product_id === params.product_id).length,
      created_at: new Date().toISOString(),
    };
    store.productImages.push(img);
    writeDevStore(store);
    return img;
  }

  const supabase = getSupabaseAdmin();
  if (params.is_primary) {
    await supabase
      .from("product_images")
      .update({ is_primary: false })
      .eq("product_id", params.product_id);
  }
  const { data, error } = await supabase
    .from("product_images")
    .insert({
      product_id: params.product_id,
      image_url: params.image_url,
      storage_path: params.storage_path ?? null,
      alt_text: params.alt_text ?? "",
      is_primary: Boolean(params.is_primary),
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as ProductImage;
}

export async function deleteProductImage(imageId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.productImages = store.productImages.filter((i) => i.id !== imageId);
    writeDevStore(store);
    return;
  }
  const supabase = getSupabaseAdmin();
  const { data: img } = await supabase.from("product_images").select("storage_path").eq("id", imageId).single();
  if (img?.storage_path) {
    await supabase.storage.from(envConfig.supabaseStorageBucket).remove([img.storage_path]);
  }
  await supabase.from("product_images").delete().eq("id", imageId);
}

// ==============================================================================
// CATEGORIES
// ==============================================================================

export async function listCategories(): Promise<ProductCategory[]> {
  if (!isSupabaseConfigured()) {
    return readDevStore().categories.sort((a, b) => a.display_order - b.display_order);
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("product_categories")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ProductCategory[];
}

export async function createCategory(input: {
  name: string;
  slug: string;
  fragrance_family?: string | null;
  description?: string | null;
  display_order?: number;
}): Promise<ProductCategory> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const now = new Date().toISOString();
    const cat: ProductCategory = {
      id: crypto.randomUUID(),
      name: input.name,
      slug: input.slug,
      fragrance_family: input.fragrance_family ?? null,
      description: input.description ?? null,
      display_order: input.display_order ?? store.categories.length + 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    store.categories.push(cat);
    writeDevStore(store);
    return cat;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("product_categories").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return data as ProductCategory;
}

export async function deleteCategory(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.categories = store.categories.filter((c) => c.id !== id);
    writeDevStore(store);
    return;
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("product_categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ==============================================================================
// VOLUMES & PRICING
// ==============================================================================

export async function listAllVolumesWithProduct(): Promise<
  Array<ProductVolume & { product_name: string; product_slug: string }>
> {
  const products = await listProducts({ includeUnpublished: true });
  const result: Array<ProductVolume & { product_name: string; product_slug: string }> = [];
  for (const p of products) {
    for (const v of p.volumes) {
      result.push({
        ...v,
        product_name: p.name,
        product_slug: p.slug,
      });
    }
  }
  return result;
}

export async function createProductVolume(input: {
  product_id: string;
  volume_ml: number;
  volume_label?: string;
  price_inr: number;
  sku: string;
  stock_quantity: number;
  is_available: boolean;
}): Promise<ProductVolume> {
  const label = input.volume_label || `${input.volume_ml} ml`;
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    if (store.productVolumes.some((v) => v.product_id === input.product_id && v.volume_ml === input.volume_ml)) {
      throw new Error(`Volume ${label} already exists for this perfume.`);
    }
    if (store.productVolumes.some((v) => v.sku.toLowerCase() === input.sku.toLowerCase())) {
      throw new Error(`SKU "${input.sku}" is already assigned.`);
    }
    const now = new Date().toISOString();
    const vol: ProductVolume = {
      id: crypto.randomUUID(),
      product_id: input.product_id,
      volume_ml: input.volume_ml,
      volume_label: label,
      price_inr: input.price_inr,
      sku: input.sku,
      stock_quantity: input.stock_quantity,
      is_available: input.is_available,
      sort_order: input.volume_ml,
      created_at: now,
      updated_at: now,
    };
    store.productVolumes.push(vol);
    writeDevStore(store);
    return vol;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("product_volumes")
    .insert({
      product_id: input.product_id,
      volume_ml: input.volume_ml,
      volume_label: label,
      price_inr: input.price_inr,
      sku: input.sku,
      stock_quantity: input.stock_quantity,
      is_available: input.is_available,
      sort_order: input.volume_ml,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await supabase.from("inventory").insert({
    product_id: input.product_id,
    volume_id: data.id,
    stock_quantity: input.stock_quantity,
    low_stock_threshold: 5,
    last_restocked_at: new Date().toISOString(),
  });

  return { ...data, price_inr: Number(data.price_inr) } as ProductVolume;
}

export async function updateProductVolume(
  volumeId: string,
  patch: Partial<{
    volume_ml: number;
    volume_label: string;
    price_inr: number;
    sku: string;
    stock_quantity: number;
    is_available: boolean;
  }>
): Promise<ProductVolume | null> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.productVolumes.findIndex((v) => v.id === volumeId);
    if (idx === -1) return null;
    const updated = {
      ...store.productVolumes[idx],
      ...patch,
      volume_label:
        patch.volume_label ??
        (patch.volume_ml ? `${patch.volume_ml} ml` : store.productVolumes[idx].volume_label),
      updated_at: new Date().toISOString(),
    };
    store.productVolumes[idx] = updated;
    writeDevStore(store);
    return updated;
  }

  const supabase = getSupabaseAdmin();
  const payload = {
    ...patch,
    ...(patch.volume_ml && !patch.volume_label ? { volume_label: `${patch.volume_ml} ml` } : {}),
  };
  const { data, error } = await supabase
    .from("product_volumes")
    .update(payload)
    .eq("id", volumeId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  if (patch.stock_quantity !== undefined) {
    await supabase
      .from("inventory")
      .update({ stock_quantity: patch.stock_quantity })
      .eq("volume_id", volumeId);
  }
  return { ...data, price_inr: Number(data.price_inr) } as ProductVolume;
}

export async function deleteProductVolume(volumeId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.productVolumes = store.productVolumes.filter((v) => v.id !== volumeId);
    writeDevStore(store);
    return;
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("product_volumes").delete().eq("id", volumeId);
  if (error) throw new Error(error.message);
}

// ==============================================================================
// DISCOUNTS
// ==============================================================================

export async function listDiscounts(): Promise<Discount[]> {
  if (!isSupabaseConfigured()) {
    return readDevStore().discounts;
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("discounts").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((d) => ({
    ...d,
    discount_value: Number(d.discount_value),
    min_order_amount: Number(d.min_order_amount),
    max_discount_amount: d.max_discount_amount ? Number(d.max_discount_amount) : null,
  })) as Discount[];
}

export async function listPublicActiveDiscounts(): Promise<
  Array<
    Pick<
      Discount,
      "id" | "code" | "description" | "discount_type" | "discount_value" | "min_order_amount" | "max_discount_amount"
    >
  >
> {
  const all = await listDiscounts();
  const now = Date.now();
  return all
    .filter((d) => {
      if (!d.is_active) return false;
      if (d.valid_from && new Date(d.valid_from).getTime() > now) return false;
      if (d.valid_until && new Date(d.valid_until).getTime() < now) return false;
      if (d.usage_limit !== null && d.used_count >= d.usage_limit) return false;
      return true;
    })
    .map((d) => ({
      id: d.id,
      code: d.code,
      description: d.description,
      discount_type: d.discount_type,
      discount_value: d.discount_value,
      min_order_amount: d.min_order_amount,
      max_discount_amount: d.max_discount_amount,
    }));
}

export async function createDiscount(input: {
  code: string;
  description?: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount?: number;
  max_discount_amount?: number | null;
  usage_limit?: number | null;
  valid_until?: string | null;
  is_active?: boolean;
}): Promise<Discount> {
  const normalizedCode = input.code.trim().toUpperCase();
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    if (store.discounts.some((x) => x.code.toUpperCase() === normalizedCode)) {
      throw new Error(`Coupon code "${normalizedCode}" already exists.`);
    }
    const d: Discount = {
      id: crypto.randomUUID(),
      code: normalizedCode,
      description: input.description ?? null,
      discount_type: input.discount_type,
      discount_value: input.discount_value,
      min_order_amount: input.min_order_amount ?? 0,
      max_discount_amount: input.max_discount_amount ?? null,
      usage_limit: input.usage_limit ?? null,
      used_count: 0,
      is_active: input.is_active ?? true,
      valid_from: new Date().toISOString(),
      valid_until: input.valid_until ?? null,
    };
    store.discounts.push(d);
    writeDevStore(store);
    return d;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("discounts")
    .insert({
      code: normalizedCode,
      description: input.description ?? null,
      discount_type: input.discount_type,
      discount_value: input.discount_value,
      min_order_amount: input.min_order_amount ?? 0,
      max_discount_amount: input.max_discount_amount ?? null,
      usage_limit: input.usage_limit ?? null,
      valid_until: input.valid_until ?? null,
      is_active: input.is_active ?? true,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return {
    ...data,
    discount_value: Number(data.discount_value),
    min_order_amount: Number(data.min_order_amount),
    max_discount_amount: data.max_discount_amount ? Number(data.max_discount_amount) : null,
  } as Discount;
}

export async function updateDiscount(
  id: string,
  patch: Partial<{
    code: string;
    description: string | null;
    discount_type: "percentage" | "fixed";
    discount_value: number;
    min_order_amount: number;
    max_discount_amount: number | null;
    usage_limit: number | null;
    valid_until: string | null;
    is_active: boolean;
  }>
): Promise<Discount | null> {
  const payload = {
    ...patch,
    ...(patch.code ? { code: patch.code.trim().toUpperCase() } : {}),
  };
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.discounts.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    store.discounts[idx] = { ...store.discounts[idx], ...payload };
    writeDevStore(store);
    return store.discounts[idx];
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("discounts")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return {
    ...data,
    discount_value: Number(data.discount_value),
    min_order_amount: Number(data.min_order_amount),
    max_discount_amount: data.max_discount_amount ? Number(data.max_discount_amount) : null,
  } as Discount;
}

export async function deleteDiscount(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.discounts = store.discounts.filter((d) => d.id !== id);
    writeDevStore(store);
    return;
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("discounts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function validateDiscountCode(
  code: string,
  subtotalInr: number
): Promise<{
  valid: boolean;
  eligibleForCart: boolean;
  remainingInr: number;
  discountAmountInr: number;
  discount?: Discount;
  reason?: string;
}> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      eligibleForCart: false,
      remainingInr: 0,
      discountAmountInr: 0,
      reason: "Please enter a discount code.",
    };
  }
  const all = await listDiscounts();
  const d = all.find((x) => x.code.toUpperCase() === normalized);
  if (!d || !d.is_active) {
    return {
      valid: false,
      eligibleForCart: false,
      remainingInr: 0,
      discountAmountInr: 0,
      reason: "This privilege code is invalid or inactive.",
    };
  }
  const now = Date.now();
  if (d.valid_from && new Date(d.valid_from).getTime() > now) {
    return {
      valid: false,
      eligibleForCart: false,
      remainingInr: 0,
      discountAmountInr: 0,
      reason: "This code is not yet active.",
    };
  }
  if (d.valid_until && new Date(d.valid_until).getTime() < now) {
    return {
      valid: false,
      eligibleForCart: false,
      remainingInr: 0,
      discountAmountInr: 0,
      reason: "This code has expired.",
    };
  }
  if (d.usage_limit !== null && d.used_count >= d.usage_limit) {
    return {
      valid: false,
      eligibleForCart: false,
      remainingInr: 0,
      discountAmountInr: 0,
      reason: "Usage limit reached for this code.",
    };
  }
  if (subtotalInr < d.min_order_amount) {
    const remaining = Math.ceil(d.min_order_amount - subtotalInr);
    return {
      valid: false,
      eligibleForCart: true,
      remainingInr: remaining,
      discountAmountInr: 0,
      discount: d,
      reason: `Add ₹${remaining.toLocaleString("en-IN")} more to use coupon ${d.code} (minimum shopping ₹${d.min_order_amount.toLocaleString("en-IN")}).`,
    };
  }

  let amount =
    d.discount_type === "percentage" ? Math.round((subtotalInr * d.discount_value) / 100) : d.discount_value;
  if (d.max_discount_amount !== null) {
    amount = Math.min(amount, d.max_discount_amount);
  }
  amount = Math.min(amount, subtotalInr);

  return {
    valid: true,
    eligibleForCart: true,
    remainingInr: 0,
    discountAmountInr: amount,
    discount: d,
  };
}

// ==============================================================================
// CARTS (SERVER-PERSISTED IN SUPABASE / DEV STORE)
// ==============================================================================

async function computeCartSummary(
  cartId: string,
  discountCode: string | null,
  rawItems: Array<{ id: string; product_id: string; volume_id: string; quantity: number }>
): Promise<CartSummary> {
  const [products, settings] = await Promise.all([
    listProducts({ includeUnpublished: false }),
    getStoreSettings(),
  ]);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const items: CartItemWithDetails[] = [];

  for (const raw of rawItems) {
    const product = productMap.get(raw.product_id);
    if (!product) continue;
    const vol = product.volumes.find((v) => v.id === raw.volume_id);
    if (!vol) continue;
    const unitPrice = Number(vol.price_inr);
    const primaryImg = product.images[0]?.image_url ?? "/images/royal-oud-signature.jpg";
    items.push({
      id: raw.id,
      cart_id: cartId,
      product_id: product.id,
      volume_id: vol.id,
      quantity: raw.quantity,
      unit_price_inr: unitPrice,
      product_name: product.name,
      product_slug: product.slug,
      product_brand: product.brand,
      product_image: primaryImg,
      volume_ml: vol.volume_ml,
      volume_label: vol.volume_label,
      sku: vol.sku,
      stock_quantity: vol.stock_quantity,
      is_available: vol.is_available && vol.stock_quantity > 0,
      line_total_inr: unitPrice * raw.quantity,
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.line_total_inr, 0);
  let discountAmount = 0;
  let activeDiscountCode = discountCode;
  let discountNotice: CartSummary["discount_notice"] = null;

  if (discountCode && subtotal > 0) {
    const check = await validateDiscountCode(discountCode, subtotal);
    if (check.valid) {
      discountAmount = check.discountAmountInr;
    } else if (check.eligibleForCart && check.discount && check.remainingInr > 0) {
      // Keep the coupon code attached so it activates automatically once subtotal reaches min_order_amount
      discountAmount = 0;
      discountNotice = {
        code: check.discount.code,
        min_order_amount: check.discount.min_order_amount,
        remaining_inr: check.remainingInr,
        discount_label:
          check.discount.discount_type === "percentage"
            ? `${check.discount.discount_value}% off`
            : `₹${check.discount.discount_value.toLocaleString("en-IN")} off`,
      };
    } else {
      activeDiscountCode = null;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryFee =
    items.length === 0
      ? 0
      : afterDiscount >= settings.free_shipping_threshold_inr
        ? 0
        : settings.standard_delivery_fee_inr;

  return {
    id: cartId,
    discount_code: activeDiscountCode,
    items,
    subtotal_inr: subtotal,
    discount_amount_inr: discountAmount,
    delivery_fee_inr: deliveryFee,
    total_amount_inr: afterDiscount + deliveryFee,
    free_shipping_threshold_inr: settings.free_shipping_threshold_inr,
    discount_notice: discountNotice,
  };
}

export async function getCartByToken(sessionToken: string): Promise<CartSummary> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    let cart = store.carts.find((c) => c.session_token === sessionToken);
    if (!cart) {
      const now = new Date().toISOString();
      cart = {
        id: crypto.randomUUID(),
        session_token: sessionToken,
        discount_code: null,
        created_at: now,
        updated_at: now,
      };
      store.carts.push(cart);
      writeDevStore(store);
    }
    const items = store.cartItems.filter((ci) => ci.cart_id === cart.id);
    return computeCartSummary(cart.id, cart.discount_code, items);
  }

  const supabase = getSupabaseAdmin();
  let { data: cart } = await supabase
    .from("carts")
    .select("*")
    .eq("session_token", sessionToken)
    .maybeSingle();

  if (!cart) {
    const { data: created, error } = await supabase
      .from("carts")
      .insert({ session_token: sessionToken })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    cart = created;
  }

  const { data: items, error: itemErr } = await supabase
    .from("cart_items")
    .select("*")
    .eq("cart_id", cart.id)
    .order("created_at", { ascending: true });
  if (itemErr) throw new Error(itemErr.message);

  return computeCartSummary(cart.id, cart.discount_code, items ?? []);
}

export async function addOrUpdateCartItem(
  sessionToken: string,
  params: { product_id: string; volume_id: string; quantity: number }
): Promise<CartSummary> {
  const product = await getProductById(params.product_id);
  if (!product || !product.is_published) {
    throw new Error("Fragrance not found.");
  }
  const volume = product.volumes.find((v) => v.id === params.volume_id);
  if (!volume) {
    throw new Error("Selected volume does not exist for this fragrance.");
  }
  if (!volume.is_available || volume.stock_quantity < 1) {
    throw new Error(`${volume.volume_label} is currently out of stock.`);
  }
  if (params.quantity > volume.stock_quantity) {
    throw new Error(`Only ${volume.stock_quantity} units available in ${volume.volume_label}.`);
  }

  const cart = await getCartByToken(sessionToken);

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const existingIdx = store.cartItems.findIndex(
      (ci) => ci.cart_id === cart.id && ci.volume_id === params.volume_id
    );
    const now = new Date().toISOString();
    if (existingIdx >= 0) {
      const nextQty = Math.min(volume.stock_quantity, store.cartItems[existingIdx].quantity + params.quantity);
      store.cartItems[existingIdx].quantity = nextQty;
      store.cartItems[existingIdx].unit_price_inr = volume.price_inr;
      store.cartItems[existingIdx].updated_at = now;
    } else {
      store.cartItems.push({
        id: crypto.randomUUID(),
        cart_id: cart.id,
        product_id: product.id,
        volume_id: volume.id,
        quantity: params.quantity,
        unit_price_inr: volume.price_inr,
        created_at: now,
        updated_at: now,
      });
    }
    writeDevStore(store);
    return getCartByToken(sessionToken);
  }

  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("cart_items")
    .select("*")
    .eq("cart_id", cart.id)
    .eq("volume_id", volume.id)
    .maybeSingle();

  if (existing) {
    const nextQty = Math.min(volume.stock_quantity, existing.quantity + params.quantity);
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: nextQty, unit_price_inr: volume.price_inr })
      .eq("id", existing.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("cart_items").insert({
      cart_id: cart.id,
      product_id: product.id,
      volume_id: volume.id,
      quantity: params.quantity,
      unit_price_inr: volume.price_inr,
    });
    if (error) throw new Error(error.message);
  }

  return getCartByToken(sessionToken);
}

export async function updateCartItemDetails(
  sessionToken: string,
  cartItemId: string,
  patch: { quantity?: number; volume_id?: string }
): Promise<CartSummary> {
  const cart = await getCartByToken(sessionToken);
  const currentItem = cart.items.find((i) => i.id === cartItemId);
  if (!currentItem) {
    throw new Error("Cart item not found.");
  }

  const product = await getProductById(currentItem.product_id);
  if (!product) throw new Error("Product not found.");

  const targetVolumeId = patch.volume_id ?? currentItem.volume_id;
  const targetVolume = product.volumes.find((v) => v.id === targetVolumeId);
  if (!targetVolume || !targetVolume.is_available || targetVolume.stock_quantity < 1) {
    throw new Error("Requested volume is unavailable.");
  }

  const nextQty = patch.quantity ?? currentItem.quantity;
  if (nextQty <= 0) {
    return removeCartItem(sessionToken, cartItemId);
  }
  if (nextQty > targetVolume.stock_quantity) {
    throw new Error(`Only ${targetVolume.stock_quantity} units available in ${targetVolume.volume_label}.`);
  }

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    // If changing volume to one already in cart, merge
    const duplicate = store.cartItems.find(
      (ci) => ci.cart_id === cart.id && ci.volume_id === targetVolumeId && ci.id !== cartItemId
    );
    if (duplicate) {
      duplicate.quantity = Math.min(targetVolume.stock_quantity, duplicate.quantity + nextQty);
      duplicate.unit_price_inr = targetVolume.price_inr;
      store.cartItems = store.cartItems.filter((ci) => ci.id !== cartItemId);
    } else {
      const idx = store.cartItems.findIndex((ci) => ci.id === cartItemId);
      if (idx >= 0) {
        store.cartItems[idx].volume_id = targetVolumeId;
        store.cartItems[idx].quantity = nextQty;
        store.cartItems[idx].unit_price_inr = targetVolume.price_inr;
        store.cartItems[idx].updated_at = new Date().toISOString();
      }
    }
    writeDevStore(store);
    return getCartByToken(sessionToken);
  }

  const supabase = getSupabaseAdmin();
  const { data: duplicate } = await supabase
    .from("cart_items")
    .select("*")
    .eq("cart_id", cart.id)
    .eq("volume_id", targetVolumeId)
    .neq("id", cartItemId)
    .maybeSingle();

  if (duplicate) {
    await supabase
      .from("cart_items")
      .update({
        quantity: Math.min(targetVolume.stock_quantity, duplicate.quantity + nextQty),
        unit_price_inr: targetVolume.price_inr,
      })
      .eq("id", duplicate.id);
    await supabase.from("cart_items").delete().eq("id", cartItemId);
  } else {
    const { error } = await supabase
      .from("cart_items")
      .update({
        volume_id: targetVolumeId,
        quantity: nextQty,
        unit_price_inr: targetVolume.price_inr,
      })
      .eq("id", cartItemId)
      .eq("cart_id", cart.id);
    if (error) throw new Error(error.message);
  }

  return getCartByToken(sessionToken);
}

export async function removeCartItem(sessionToken: string, cartItemId: string): Promise<CartSummary> {
  const cart = await getCartByToken(sessionToken);
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.cartItems = store.cartItems.filter((ci) => !(ci.id === cartItemId && ci.cart_id === cart.id));
    writeDevStore(store);
    return getCartByToken(sessionToken);
  }

  const supabase = getSupabaseAdmin();
  await supabase.from("cart_items").delete().eq("id", cartItemId).eq("cart_id", cart.id);
  return getCartByToken(sessionToken);
}

export async function setCartDiscountCode(sessionToken: string, code: string | null): Promise<CartSummary> {
  const cart = await getCartByToken(sessionToken);
  if (code) {
    const check = await validateDiscountCode(code, cart.subtotal_inr);
    if (!check.valid && !check.eligibleForCart) {
      throw new Error(check.reason || "Invalid discount code.");
    }
  }

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const target = store.carts.find((c) => c.id === cart.id);
    if (target) {
      target.discount_code = code ? code.trim().toUpperCase() : null;
      writeDevStore(store);
    }
    return getCartByToken(sessionToken);
  }

  const supabase = getSupabaseAdmin();
  await supabase
    .from("carts")
    .update({ discount_code: code ? code.trim().toUpperCase() : null })
    .eq("id", cart.id);
  return getCartByToken(sessionToken);
}

export async function clearCart(sessionToken: string): Promise<void> {
  const cart = await getCartByToken(sessionToken);
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.cartItems = store.cartItems.filter((ci) => ci.cart_id !== cart.id);
    const target = store.carts.find((c) => c.id === cart.id);
    if (target) target.discount_code = null;
    writeDevStore(store);
    return;
  }
  const supabase = getSupabaseAdmin();
  await supabase.from("cart_items").delete().eq("cart_id", cart.id);
  await supabase.from("carts").update({ discount_code: null }).eq("id", cart.id);
}

// ==============================================================================
// ORDERS, PAYMENTS, SHIPMENTS & RECEIPTS
// ==============================================================================

export interface CreateOrderInput {
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
  shipping_house: string;
  shipping_street: string;
  shipping_area: string;
  shipping_city: string;
  shipping_state: string;
  shipping_pin_code: string;
  shipping_landmark?: string | null;
  delivery_instructions?: string | null;
  cart: CartSummary;
}

export async function createPendingOrder(
  input: CreateOrderInput,
  razorpayOrderId: string
): Promise<Order> {
  const orderNumber = `OMS-${new Date().getFullYear()}-${String(crypto.randomInt(100000, 999999))}`;
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    let customer = store.customers.find(
      (c) => c.email.toLowerCase() === input.customer_email.toLowerCase()
    );
    if (!customer) {
      customer = {
        id: crypto.randomUUID(),
        full_name: input.customer_name,
        email: input.customer_email,
        mobile: input.customer_mobile,
        whatsapp_number: input.customer_mobile,
        created_at: now,
        updated_at: now,
      };
      store.customers.push(customer);
    }

    const orderId = crypto.randomUUID();
    const orderRecord: Omit<Order, "items" | "payment" | "shipment" | "receipt_deliveries"> = {
      id: orderId,
      order_number: orderNumber,
      customer_id: customer.id,
      customer_name: input.customer_name,
      customer_email: input.customer_email,
      customer_mobile: input.customer_mobile,
      shipping_house: input.shipping_house,
      shipping_street: input.shipping_street,
      shipping_area: input.shipping_area,
      shipping_city: input.shipping_city,
      shipping_state: input.shipping_state,
      shipping_pin_code: input.shipping_pin_code,
      shipping_landmark: input.shipping_landmark ?? null,
      delivery_instructions: input.delivery_instructions ?? null,
      subtotal_inr: input.cart.subtotal_inr,
      delivery_fee_inr: input.cart.delivery_fee_inr,
      discount_code: input.cart.discount_code,
      discount_amount_inr: input.cart.discount_amount_inr,
      total_amount_inr: input.cart.total_amount_inr,
      payment_status: "Payment Pending",
      delivery_status: "Order Placed",
      order_status: "Payment Pending",
      receipt_preference: null,
      receipt_delivery_status: "Pending",
      internal_notes: null,
      created_at: now,
      updated_at: now,
    };
    store.orders.push(orderRecord);

    for (const item of input.cart.items) {
      store.orderItems.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: item.product_id,
        volume_id: item.volume_id,
        product_name: item.product_name,
        product_brand: item.product_brand,
        volume_label: item.volume_label,
        volume_ml: item.volume_ml,
        sku: item.sku,
        quantity: item.quantity,
        unit_price_inr: item.unit_price_inr,
        line_total_inr: item.line_total_inr,
      });
    }

    store.payments.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      gateway: "razorpay",
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: null,
      razorpay_signature: null,
      amount_inr: input.cart.total_amount_inr,
      currency: "INR",
      method: null,
      status: "created",
      error_description: null,
      verified_at: null,
      created_at: now,
    });

    store.shipments.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      courier_partner: "DELHIVERY",
      awb_number: null,
      shipment_status: "Pending Creation",
      courier_status: null,
      estimated_delivery: null,
      tracking_url: null,
      tracking_events: [],
      is_manual_fallback: false,
      created_at: now,
      updated_at: now,
    });

    writeDevStore(store);
    return (await getOrderByNumber(orderNumber))!;
  }

  const supabase = getSupabaseAdmin();
  const { data: customer } = await supabase
    .from("customers")
    .upsert(
      {
        full_name: input.customer_name,
        email: input.customer_email,
        mobile: input.customer_mobile,
        whatsapp_number: input.customer_mobile,
      },
      { onConflict: "email" }
    )
    .select("*")
    .single();

  if (customer) {
    await supabase.from("customer_addresses").insert({
      customer_id: customer.id,
      house_number: input.shipping_house,
      street_address: input.shipping_street,
      area: input.shipping_area,
      city: input.shipping_city,
      state: input.shipping_state,
      pin_code: input.shipping_pin_code,
      landmark: input.shipping_landmark ?? null,
      delivery_instructions: input.delivery_instructions ?? null,
      is_default: true,
    });
  }

  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_id: customer?.id ?? null,
      customer_name: input.customer_name,
      customer_email: input.customer_email,
      customer_mobile: input.customer_mobile,
      shipping_house: input.shipping_house,
      shipping_street: input.shipping_street,
      shipping_area: input.shipping_area,
      shipping_city: input.shipping_city,
      shipping_state: input.shipping_state,
      shipping_pin_code: input.shipping_pin_code,
      shipping_landmark: input.shipping_landmark ?? null,
      delivery_instructions: input.delivery_instructions ?? null,
      subtotal_inr: input.cart.subtotal_inr,
      delivery_fee_inr: input.cart.delivery_fee_inr,
      discount_code: input.cart.discount_code,
      discount_amount_inr: input.cart.discount_amount_inr,
      total_amount_inr: input.cart.total_amount_inr,
      payment_status: "Payment Pending",
      delivery_status: "Order Placed",
      order_status: "Payment Pending",
    })
    .select("*")
    .single();
  if (orderErr) throw new Error(orderErr.message);

  await supabase.from("order_items").insert(
    input.cart.items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      volume_id: item.volume_id,
      product_name: item.product_name,
      product_brand: item.product_brand,
      volume_label: item.volume_label,
      volume_ml: item.volume_ml,
      sku: item.sku,
      quantity: item.quantity,
      unit_price_inr: item.unit_price_inr,
      line_total_inr: item.line_total_inr,
    }))
  );

  await supabase.from("payments").insert({
    order_id: order.id,
    gateway: "razorpay",
    razorpay_order_id: razorpayOrderId,
    amount_inr: input.cart.total_amount_inr,
    currency: "INR",
    status: "created",
  });

  await supabase.from("shipments").insert({
    order_id: order.id,
    courier_partner: "DELHIVERY",
    shipment_status: "Pending Creation",
  });

  return (await getOrderByNumber(orderNumber))!;
}

export async function createCodOrder(input: CreateOrderInput): Promise<Order> {
  const orderNumber = `OMS-${new Date().getFullYear()}-${String(crypto.randomInt(100000, 999999))}`;
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    let customer = store.customers.find(
      (c) => c.email.toLowerCase() === input.customer_email.toLowerCase()
    );
    if (!customer) {
      customer = {
        id: crypto.randomUUID(),
        full_name: input.customer_name,
        email: input.customer_email,
        mobile: input.customer_mobile,
        whatsapp_number: input.customer_mobile,
        created_at: now,
        updated_at: now,
      };
      store.customers.push(customer);
    }

    const orderId = crypto.randomUUID();
    store.orders.push({
      id: orderId,
      order_number: orderNumber,
      customer_id: customer.id,
      customer_name: input.customer_name,
      customer_email: input.customer_email,
      customer_mobile: input.customer_mobile,
      shipping_house: input.shipping_house,
      shipping_street: input.shipping_street,
      shipping_area: input.shipping_area,
      shipping_city: input.shipping_city,
      shipping_state: input.shipping_state,
      shipping_pin_code: input.shipping_pin_code,
      shipping_landmark: input.shipping_landmark ?? null,
      delivery_instructions: input.delivery_instructions ?? null,
      subtotal_inr: input.cart.subtotal_inr,
      delivery_fee_inr: input.cart.delivery_fee_inr,
      discount_code: input.cart.discount_code,
      discount_amount_inr: input.cart.discount_amount_inr,
      total_amount_inr: input.cart.total_amount_inr,
      payment_status: "Payment Pending",
      delivery_status: "Order Placed",
      order_status: "Processing",
      receipt_preference: null,
      receipt_delivery_status: "Pending",
      internal_notes: "Cash on Delivery (COD)",
      created_at: now,
      updated_at: now,
    });

    for (const item of input.cart.items) {
      store.orderItems.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: item.product_id,
        volume_id: item.volume_id,
        product_name: item.product_name,
        product_brand: item.product_brand,
        volume_label: item.volume_label,
        volume_ml: item.volume_ml,
        sku: item.sku,
        quantity: item.quantity,
        unit_price_inr: item.unit_price_inr,
        line_total_inr: item.line_total_inr,
      });

      const vol = store.productVolumes.find((v) => v.id === item.volume_id);
      if (vol) {
        vol.stock_quantity = Math.max(0, vol.stock_quantity - item.quantity);
        if (vol.stock_quantity === 0) vol.is_available = false;
      }
    }

    store.payments.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      gateway: "cod",
      razorpay_order_id: null,
      razorpay_payment_id: null,
      razorpay_signature: null,
      amount_inr: input.cart.total_amount_inr,
      currency: "INR",
      method: "cod",
      status: "created",
      error_description: null,
      verified_at: null,
      created_at: now,
    });

    store.shipments.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      courier_partner: "DELHIVERY",
      awb_number: null,
      shipment_status: "Pending Creation",
      courier_status: null,
      estimated_delivery: null,
      tracking_url: null,
      tracking_events: [],
      is_manual_fallback: false,
      created_at: now,
      updated_at: now,
    });

    writeDevStore(store);
    return (await getOrderByNumber(orderNumber))!;
  }

  const supabase = getSupabaseAdmin();
  const { data: customer } = await supabase
    .from("customers")
    .upsert(
      {
        full_name: input.customer_name,
        email: input.customer_email,
        mobile: input.customer_mobile,
        whatsapp_number: input.customer_mobile,
      },
      { onConflict: "email" }
    )
    .select("*")
    .single();

  if (customer) {
    await supabase.from("customer_addresses").insert({
      customer_id: customer.id,
      house_number: input.shipping_house,
      street_address: input.shipping_street,
      area: input.shipping_area,
      city: input.shipping_city,
      state: input.shipping_state,
      pin_code: input.shipping_pin_code,
      landmark: input.shipping_landmark ?? null,
      delivery_instructions: input.delivery_instructions ?? null,
      is_default: true,
    });
  }

  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_id: customer?.id ?? null,
      customer_name: input.customer_name,
      customer_email: input.customer_email,
      customer_mobile: input.customer_mobile,
      shipping_house: input.shipping_house,
      shipping_street: input.shipping_street,
      shipping_area: input.shipping_area,
      shipping_city: input.shipping_city,
      shipping_state: input.shipping_state,
      shipping_pin_code: input.shipping_pin_code,
      shipping_landmark: input.shipping_landmark ?? null,
      delivery_instructions: input.delivery_instructions ?? null,
      subtotal_inr: input.cart.subtotal_inr,
      delivery_fee_inr: input.cart.delivery_fee_inr,
      discount_code: input.cart.discount_code,
      discount_amount_inr: input.cart.discount_amount_inr,
      total_amount_inr: input.cart.total_amount_inr,
      payment_status: "Payment Pending",
      delivery_status: "Order Placed",
      order_status: "Processing",
      internal_notes: "Cash on Delivery (COD)",
    })
    .select("*")
    .single();
  if (orderErr) throw new Error(orderErr.message);

  await supabase.from("order_items").insert(
    input.cart.items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      volume_id: item.volume_id,
      product_name: item.product_name,
      product_brand: item.product_brand,
      volume_label: item.volume_label,
      volume_ml: item.volume_ml,
      sku: item.sku,
      quantity: item.quantity,
      unit_price_inr: item.unit_price_inr,
      line_total_inr: item.line_total_inr,
    }))
  );

  // Decrement stock for confirmed COD order
  for (const item of input.cart.items) {
    const { data: vol } = await supabase
      .from("product_volumes")
      .select("stock_quantity")
      .eq("id", item.volume_id)
      .single();
    if (vol) {
      const nextStock = Math.max(0, vol.stock_quantity - item.quantity);
      await supabase
        .from("product_volumes")
        .update({ stock_quantity: nextStock, is_available: nextStock > 0 })
        .eq("id", item.volume_id);
      await supabase
        .from("inventory")
        .update({ stock_quantity: nextStock })
        .eq("volume_id", item.volume_id);
    }
  }

  await supabase.from("payments").insert({
    order_id: order.id,
    gateway: "cod",
    method: "cod",
    amount_inr: input.cart.total_amount_inr,
    currency: "INR",
    status: "created",
  });

  await supabase.from("shipments").insert({
    order_id: order.id,
    courier_partner: "DELHIVERY",
    shipment_status: "Pending Creation",
  });

  return (await getOrderByNumber(orderNumber))!;
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | null> {
  const orders = await listOrders({ search: orderNumber });
  return orders.find((o) => o.order_number.toUpperCase() === orderNumber.toUpperCase()) ?? null;
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const orders = await listOrders({});
  return orders.find((o) => o.id === orderId) ?? null;
}

export async function getOrderByRazorpayOrderId(rpOrderId: string): Promise<Order | null> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const p = store.payments.find((pay) => pay.razorpay_order_id === rpOrderId);
    if (!p) return null;
    return getOrderById(p.order_id);
  }
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("payments")
    .select("order_id")
    .eq("razorpay_order_id", rpOrderId)
    .maybeSingle();
  if (!data?.order_id) return null;
  return getOrderById(data.order_id);
}

export async function listOrders(filters?: {
  search?: string;
  paymentStatus?: string;
  deliveryStatus?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<Order[]> {
  let hydrated: Order[] = [];

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    hydrated = store.orders
      .map((o) => ({
        ...o,
        items: store.orderItems.filter((i) => i.order_id === o.id),
        payment: store.payments.find((p) => p.order_id === o.id) ?? null,
        shipment: store.shipments.find((s) => s.order_id === o.id) ?? null,
        receipt_deliveries: store.receiptDeliveries.filter((r) => r.order_id === o.id),
      }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } else {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("orders")
      .select(
        `*, items:order_items(*), payments:payments(*), shipment:shipments(*), receipt_deliveries:receipt_deliveries(*)`
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    hydrated = (data ?? []).map((row) => {
      const payArr = (row.payments as PaymentRecord[]) ?? [];
      const shipVal = Array.isArray(row.shipment) ? row.shipment[0] : row.shipment;
      return {
        ...(row as Order),
        subtotal_inr: Number(row.subtotal_inr),
        delivery_fee_inr: Number(row.delivery_fee_inr),
        discount_amount_inr: Number(row.discount_amount_inr),
        total_amount_inr: Number(row.total_amount_inr),
        items: ((row.items as OrderItem[]) ?? []).map((it) => ({
          ...it,
          unit_price_inr: Number(it.unit_price_inr),
          line_total_inr: Number(it.line_total_inr),
        })),
        payment: payArr[0]
          ? { ...payArr[0], amount_inr: Number(payArr[0].amount_inr) }
          : null,
        shipment: (shipVal as ShipmentRecord) ?? null,
        receipt_deliveries: (row.receipt_deliveries as ReceiptDeliveryRecord[]) ?? [],
      };
    });
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase().trim();
    hydrated = hydrated.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_mobile.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q)
    );
  }
  if (filters?.paymentStatus && filters.paymentStatus !== "All") {
    hydrated = hydrated.filter((o) => o.payment_status === filters.paymentStatus);
  }
  if (filters?.deliveryStatus && filters.deliveryStatus !== "All") {
    hydrated = hydrated.filter((o) => o.delivery_status === filters.deliveryStatus);
  }
  if (filters?.dateFrom) {
    const from = new Date(filters.dateFrom).getTime();
    hydrated = hydrated.filter((o) => new Date(o.created_at).getTime() >= from);
  }
  if (filters?.dateTo) {
    const to = new Date(filters.dateTo).getTime() + 86400000;
    hydrated = hydrated.filter((o) => new Date(o.created_at).getTime() <= to);
  }

  return hydrated;
}

export async function markOrderPaidAndDecrementStock(params: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string | null;
  method?: string | null;
  rawPayload?: Record<string, unknown>;
}): Promise<{ order: Order; alreadyProcessed: boolean }> {
  const existing = await getOrderById(params.orderId);
  if (!existing) throw new Error("Order not found.");

  // Prevent duplicate payment processing
  if (existing.payment_status === "Paid") {
    return { order: existing, alreadyProcessed: true };
  }

  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const orderIdx = store.orders.findIndex((o) => o.id === params.orderId);
    if (orderIdx >= 0) {
      store.orders[orderIdx].payment_status = "Paid";
      store.orders[orderIdx].order_status = "Paid";
      store.orders[orderIdx].updated_at = now;
    }
    const payIdx = store.payments.findIndex((p) => p.order_id === params.orderId);
    if (payIdx >= 0) {
      store.payments[payIdx].razorpay_payment_id = params.razorpayPaymentId;
      store.payments[payIdx].razorpay_signature = params.razorpaySignature;
      store.payments[payIdx].method = params.method ?? "razorpay";
      store.payments[payIdx].status = "captured";
      store.payments[payIdx].verified_at = now;
    }
    // Decrement volume stock
    const items = store.orderItems.filter((i) => i.order_id === params.orderId);
    for (const item of items) {
      if (!item.volume_id) continue;
      const vol = store.productVolumes.find((v) => v.id === item.volume_id);
      if (vol) {
        vol.stock_quantity = Math.max(0, vol.stock_quantity - item.quantity);
        if (vol.stock_quantity === 0) vol.is_available = false;
      }
    }
    writeDevStore(store);
    return { order: (await getOrderById(params.orderId))!, alreadyProcessed: false };
  }

  const supabase = getSupabaseAdmin();
  await supabase
    .from("payments")
    .update({
      razorpay_payment_id: params.razorpayPaymentId,
      razorpay_signature: params.razorpaySignature,
      method: params.method ?? "razorpay",
      status: "captured",
      verified_at: now,
      raw_payload: params.rawPayload ?? null,
    })
    .eq("order_id", params.orderId)
    .eq("razorpay_order_id", params.razorpayOrderId);

  await supabase
    .from("orders")
    .update({
      payment_status: "Paid",
      order_status: "Paid",
    })
    .eq("id", params.orderId);

  for (const item of existing.items ?? []) {
    if (!item.volume_id) continue;
    const { data: vol } = await supabase
      .from("product_volumes")
      .select("stock_quantity")
      .eq("id", item.volume_id)
      .single();
    if (vol) {
      const nextStock = Math.max(0, vol.stock_quantity - item.quantity);
      await supabase
        .from("product_volumes")
        .update({ stock_quantity: nextStock, is_available: nextStock > 0 })
        .eq("id", item.volume_id);
      await supabase
        .from("inventory")
        .update({ stock_quantity: nextStock })
        .eq("volume_id", item.volume_id);
    }
  }

  return { order: (await getOrderById(params.orderId))!, alreadyProcessed: false };
}

export async function markOrderPaymentFailed(params: {
  orderId: string;
  status: "failed" | "abandoned";
  reason?: string;
}): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const order = store.orders.find((o) => o.id === params.orderId);
    if (order && order.payment_status !== "Paid") {
      order.payment_status = "Failed";
      order.updated_at = new Date().toISOString();
    }
    const pay = store.payments.find((p) => p.order_id === params.orderId);
    if (pay && pay.status !== "captured") {
      pay.status = params.status;
      pay.error_description = params.reason ?? null;
    }
    writeDevStore(store);
    return;
  }

  const supabase = getSupabaseAdmin();
  await supabase
    .from("payments")
    .update({ status: params.status, error_description: params.reason ?? null })
    .eq("order_id", params.orderId)
    .neq("status", "captured");
  await supabase
    .from("orders")
    .update({ payment_status: "Failed" })
    .eq("id", params.orderId)
    .neq("payment_status", "Paid");
}

export async function updateOrderAdmin(
  orderId: string,
  patch: Partial<{
    payment_status: PaymentStatus;
    delivery_status: DeliveryStatus;
    order_status: OrderStatus;
    internal_notes: string | null;
    receipt_preference: "WhatsApp" | "Email" | "Downloaded" | "Skipped";
    receipt_delivery_status: string;
  }>
): Promise<Order | null> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    store.orders[idx] = {
      ...store.orders[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    };
    writeDevStore(store);
    return getOrderById(orderId);
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("orders").update(patch).eq("id", orderId);
  if (error) throw new Error(error.message);
  return getOrderById(orderId);
}

export async function deleteOrderById(orderId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const prev = store.orders.length;
    store.orders = store.orders.filter((o) => o.id !== orderId);
    if (store.orders.length === prev) return false;
    store.orderItems = store.orderItems.filter((i) => i.order_id !== orderId);
    store.payments = store.payments.filter((p) => p.order_id !== orderId);
    store.shipments = store.shipments.filter((s) => s.order_id !== orderId);
    store.receiptDeliveries = store.receiptDeliveries.filter((r) => r.order_id !== orderId);
    writeDevStore(store);
    return true;
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("orders").delete().eq("id", orderId);
  if (error) throw new Error(error.message);
  return true;
}

export async function deleteOrdersByDate(params: {
  dateFrom?: string;
  dateTo?: string;
}): Promise<number> {
  const fromTs = params.dateFrom ? new Date(`${params.dateFrom}T00:00:00.000Z`).getTime() : null;
  const toTs = params.dateTo ? new Date(`${params.dateTo}T23:59:59.999Z`).getTime() : null;

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const toDelete = new Set<string>();
    for (const o of store.orders) {
      const t = new Date(o.created_at).getTime();
      if (fromTs !== null && t < fromTs) continue;
      if (toTs !== null && t > toTs) continue;
      toDelete.add(o.id);
    }
    if (toDelete.size === 0) return 0;
    store.orders = store.orders.filter((o) => !toDelete.has(o.id));
    store.orderItems = store.orderItems.filter((i) => !toDelete.has(i.order_id));
    store.payments = store.payments.filter((p) => !toDelete.has(p.order_id));
    store.shipments = store.shipments.filter((s) => !toDelete.has(s.order_id));
    store.receiptDeliveries = store.receiptDeliveries.filter((r) => !toDelete.has(r.order_id));
    writeDevStore(store);
    return toDelete.size;
  }

  const supabase = getSupabaseAdmin();
  let query = supabase.from("orders").delete({ count: "exact" });
  if (params.dateFrom) {
    query = query.gte("created_at", `${params.dateFrom}T00:00:00.000Z`);
  }
  if (params.dateTo) {
    query = query.lte("created_at", `${params.dateTo}T23:59:59.999Z`);
  }
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function updateShipmentRecord(
  orderId: string,
  patch: Partial<ShipmentRecord> & { delhivery_response?: unknown }
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.shipments.findIndex((s) => s.order_id === orderId);
    const now = new Date().toISOString();
    if (idx >= 0) {
      store.shipments[idx] = { ...store.shipments[idx], ...patch, updated_at: now };
    } else {
      store.shipments.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        courier_partner: "DELHIVERY",
        awb_number: null,
        shipment_status: "Pending Creation",
        courier_status: null,
        estimated_delivery: null,
        tracking_url: null,
        tracking_events: [],
        is_manual_fallback: false,
        created_at: now,
        updated_at: now,
        ...patch,
      });
    }
    writeDevStore(store);
    return;
  }

  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("shipments")
    .select("id")
    .eq("order_id", orderId)
    .maybeSingle();

  if (existing) {
    await supabase.from("shipments").update(patch).eq("order_id", orderId);
  } else {
    await supabase.from("shipments").insert({ order_id: orderId, ...patch });
  }
}

export async function recordReceiptDelivery(params: {
  order_id: string;
  channel: "WhatsApp" | "Email" | "Downloaded" | "Skipped";
  destination?: string | null;
  status: "sent" | "failed" | "not_configured" | "downloaded" | "skipped";
  provider_message_id?: string | null;
  error_message?: string | null;
}): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.receiptDeliveries.push({
      id: crypto.randomUUID(),
      order_id: params.order_id,
      channel: params.channel,
      destination: params.destination ?? null,
      status: params.status,
      provider_message_id: params.provider_message_id ?? null,
      error_message: params.error_message ?? null,
      created_at: new Date().toISOString(),
    });
    const order = store.orders.find((o) => o.id === params.order_id);
    if (order) {
      order.receipt_preference = params.channel;
      order.receipt_delivery_status = params.status;
      order.updated_at = new Date().toISOString();
    }
    writeDevStore(store);
    return;
  }

  const supabase = getSupabaseAdmin();
  await supabase.from("receipt_deliveries").insert({
    order_id: params.order_id,
    channel: params.channel,
    destination: params.destination ?? null,
    status: params.status,
    provider_message_id: params.provider_message_id ?? null,
    error_message: params.error_message ?? null,
  });

  await supabase
    .from("orders")
    .update({
      receipt_preference: params.channel,
      receipt_delivery_status: params.status,
    })
    .eq("id", params.order_id);
}

// ==============================================================================
// STORE SETTINGS & OWNER OTP VERIFICATIONS
// ==============================================================================

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    return readDevStore().storeSettings;
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("singleton_key", "primary")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) {
    return readDevStore().storeSettings;
  }
  return {
    ...data,
    standard_delivery_fee_inr: Number(data.standard_delivery_fee_inr),
    free_shipping_threshold_inr: Number(data.free_shipping_threshold_inr),
  } as StoreSettings;
}

export async function getPublicStoreSettings(): Promise<
  Omit<StoreSettings, "verified_owner_mobile" | "verified_owner_email">
> {
  const full = await getStoreSettings();
  const { verified_owner_mobile: _m, verified_owner_email: _e, ...pub } = full;
  return pub;
}

export async function updateWebsiteSettingsOnly(patch: {
  hero_headline?: string;
  hero_subheadline?: string;
  standard_delivery_fee_inr?: number;
  free_shipping_threshold_inr?: number;
  support_info?: string;
  business_hours?: string;
  google_maps_link?: string;
  instagram_url?: string;
  facebook_url?: string;
  twitter_url?: string;
}): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.storeSettings = {
      ...store.storeSettings,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    writeDevStore(store);
    return store.storeSettings;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("store_settings")
    .update(patch)
    .eq("singleton_key", "primary");
  if (error) throw new Error(error.message);
  return getStoreSettings();
}

export async function applySensitiveStoreInfoUpdate(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.storeSettings = {
      ...store.storeSettings,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    writeDevStore(store);
    return store.storeSettings;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("store_settings")
    .update(patch)
    .eq("singleton_key", "primary");
  if (error) throw new Error(error.message);
  return getStoreSettings();
}

export async function createOwnerVerification(params: {
  admin_user_id: string;
  channel: "sms" | "email";
  destination_masked: string;
  otp_hash: string;
  salt: string;
  pending_payload: Record<string, unknown>;
  max_attempts: number;
  expires_at: string;
}): Promise<DevVerificationRecord> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const now = new Date().toISOString();
    // Expire any earlier pending verifications for this admin
    store.ownerVerifications.forEach((v) => {
      if (v.admin_user_id === params.admin_user_id && v.status === "pending") {
        v.status = "expired";
      }
    });
    const record: DevVerificationRecord = {
      id: crypto.randomUUID(),
      admin_user_id: params.admin_user_id,
      channel: params.channel,
      destination_masked: params.destination_masked,
      otp_hash: params.otp_hash,
      salt: params.salt,
      pending_payload: params.pending_payload,
      attempts: 0,
      max_attempts: params.max_attempts,
      status: "pending",
      expires_at: params.expires_at,
      last_sent_at: now,
      verified_at: null,
      created_at: now,
    };
    store.ownerVerifications.push(record);
    writeDevStore(store);
    return record;
  }

  const supabase = getSupabaseAdmin();
  await supabase
    .from("owner_verifications")
    .update({ status: "expired" })
    .eq("admin_user_id", params.admin_user_id)
    .eq("status", "pending");

  const { data, error } = await supabase
    .from("owner_verifications")
    .insert({
      admin_user_id: params.admin_user_id,
      channel: params.channel,
      destination_masked: params.destination_masked,
      otp_hash: params.otp_hash,
      salt: params.salt,
      pending_payload: params.pending_payload,
      max_attempts: params.max_attempts,
      expires_at: params.expires_at,
      status: "pending",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as DevVerificationRecord;
}

export async function getVerificationById(id: string): Promise<DevVerificationRecord | null> {
  if (!isSupabaseConfigured()) {
    return readDevStore().ownerVerifications.find((v) => v.id === id) ?? null;
  }
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from("owner_verifications").select("*").eq("id", id).maybeSingle();
  return (data as DevVerificationRecord) ?? null;
}

export async function getLatestVerificationForAdmin(adminId: string): Promise<DevVerificationRecord | null> {
  if (!isSupabaseConfigured()) {
    const list = readDevStore()
      .ownerVerifications.filter((v) => v.admin_user_id === adminId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return list[0] ?? null;
  }
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("owner_verifications")
    .select("*")
    .eq("admin_user_id", adminId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as DevVerificationRecord) ?? null;
}

export async function updateVerificationRecord(
  id: string,
  patch: Partial<DevVerificationRecord>
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.ownerVerifications.findIndex((v) => v.id === id);
    if (idx >= 0) {
      store.ownerVerifications[idx] = { ...store.ownerVerifications[idx], ...patch };
      writeDevStore(store);
    }
    return;
  }
  const supabase = getSupabaseAdmin();
  await supabase.from("owner_verifications").update(patch).eq("id", id);
}

// ==============================================================================
// ADMIN USERS, CUSTOMERS & AUDIT LOGS
// ==============================================================================

export async function countAdminUsers(): Promise<number> {
  if (!isSupabaseConfigured()) {
    return readDevStore().adminUsers.length;
  }
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from("admin_users")
    .select("*", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function createAdminUser(input: {
  email: string;
  username: string;
  full_name: string;
  password_hash: string;
  role?: "owner" | "manager";
}): Promise<AdminUser> {
  const now = new Date().toISOString();
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim().toLowerCase();

  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    if (
      store.adminUsers.some(
        (u) => u.email.toLowerCase() === normalizedEmail || u.username.toLowerCase() === normalizedUsername
      )
    ) {
      throw new Error("An administrator with this email or username already exists.");
    }
    const admin: AdminUser = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      username: normalizedUsername,
      full_name: input.full_name.trim(),
      password_hash: input.password_hash,
      role: input.role ?? "owner",
      is_active: true,
      reset_token_hash: null,
      reset_token_expires_at: null,
      last_login_at: null,
      created_at: now,
      updated_at: now,
    };
    store.adminUsers.push(admin);
    writeDevStore(store);
    return admin;
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("admin_users")
    .insert({
      email: normalizedEmail,
      username: normalizedUsername,
      full_name: input.full_name.trim(),
      password_hash: input.password_hash,
      role: input.role ?? "owner",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as AdminUser;
}

export type PublicAdminUser = Omit<AdminUser, "password_hash" | "reset_token_hash" | "reset_token_expires_at">;

export async function listAdminUsers(): Promise<PublicAdminUser[]> {
  if (!isSupabaseConfigured()) {
    return readDevStore()
      .adminUsers.map(({ password_hash: _p, reset_token_hash: _r, reset_token_expires_at: _e, ...safe }) => safe)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("admin_users")
    .select("id, email, username, full_name, role, is_active, last_login_at, created_at, updated_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as PublicAdminUser[];
}

export async function findAdminById(id: string): Promise<PublicAdminUser | null> {
  const list = await listAdminUsers();
  return list.find((u) => u.id === id) ?? null;
}

export async function deleteAdminUser(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const prev = store.adminUsers.length;
    store.adminUsers = store.adminUsers.filter((u) => u.id !== id);
    if (store.adminUsers.length === prev) return false;
    writeDevStore(store);
    return true;
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("admin_users").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return true;
}

export async function findAdminByIdentifier(identifier: string): Promise<AdminUser | null> {
  const q = identifier.trim().toLowerCase();
  if (!isSupabaseConfigured()) {
    return (
      readDevStore().adminUsers.find(
        (u) => u.email.toLowerCase() === q || u.username.toLowerCase() === q
      ) ?? null
    );
  }
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("admin_users")
    .select("*")
    .or(`email.eq.${q},username.eq.${q}`)
    .maybeSingle();
  return (data as AdminUser) ?? null;
}

export async function updateAdminUser(id: string, patch: Partial<AdminUser>): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    const idx = store.adminUsers.findIndex((u) => u.id === id);
    if (idx >= 0) {
      store.adminUsers[idx] = {
        ...store.adminUsers[idx],
        ...patch,
        updated_at: new Date().toISOString(),
      };
      writeDevStore(store);
    }
    return;
  }
  const supabase = getSupabaseAdmin();
  await supabase.from("admin_users").update(patch).eq("id", id);
}

export async function findAdminByResetTokenHash(tokenHash: string): Promise<AdminUser | null> {
  if (!isSupabaseConfigured()) {
    return readDevStore().adminUsers.find((u) => u.reset_token_hash === tokenHash) ?? null;
  }
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("admin_users")
    .select("*")
    .eq("reset_token_hash", tokenHash)
    .maybeSingle();
  return (data as AdminUser) ?? null;
}

export async function listCustomersWithSummary() {
  const orders = await listOrders({});
  const map = new Map<
    string,
    {
      email: string;
      name: string;
      mobile: string;
      city: string;
      orderCount: number;
      totalSpentInr: number;
      lastOrderAt: string;
    }
  >();

  for (const o of orders) {
    const key = o.customer_email.toLowerCase();
    const prev = map.get(key);
    const spent = o.payment_status === "Paid" ? Number(o.total_amount_inr) : 0;
    if (!prev) {
      map.set(key, {
        email: o.customer_email,
        name: o.customer_name,
        mobile: o.customer_mobile,
        city: `${o.shipping_city}, ${o.shipping_state}`,
        orderCount: 1,
        totalSpentInr: spent,
        lastOrderAt: o.created_at,
      });
    } else {
      prev.orderCount += 1;
      prev.totalSpentInr += spent;
    }
  }
  return Array.from(map.values());
}

export async function writeAuditLog(entry: {
  actor_type: "admin" | "system" | "customer" | "webhook";
  actor_id?: string | null;
  actor_email?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  details?: Record<string, unknown>;
  ip_address?: string | null;
}): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    store.auditLogs.unshift({
      id: crypto.randomUUID(),
      actor_type: entry.actor_type,
      actor_id: entry.actor_id ?? null,
      actor_email: entry.actor_email ?? null,
      action: entry.action,
      resource_type: entry.resource_type,
      resource_id: entry.resource_id ?? null,
      details: entry.details ?? {},
      ip_address: entry.ip_address ?? null,
      created_at: new Date().toISOString(),
    });
    store.auditLogs = store.auditLogs.slice(0, 200);
    writeDevStore(store);
    return;
  }

  const supabase = getSupabaseAdmin();
  await supabase.from("audit_logs").insert({
    actor_type: entry.actor_type,
    actor_id: entry.actor_id ?? null,
    actor_email: entry.actor_email ?? null,
    action: entry.action,
    resource_type: entry.resource_type,
    resource_id: entry.resource_id ?? null,
    details: entry.details ?? {},
    ip_address: entry.ip_address ?? null,
  });
}

export async function listAuditLogs(limit = 40): Promise<AuditLog[]> {
  if (!isSupabaseConfigured()) {
    return readDevStore().auditLogs.slice(0, limit);
  }
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as AuditLog[];
}

export async function subscribeNewsletter(email: string): Promise<{ alreadySubscribed: boolean }> {
  const normalized = email.trim().toLowerCase();
  if (!isSupabaseConfigured()) {
    const store = readDevStore();
    if (store.newsletterSubscribers.some((s) => s.email === normalized)) {
      return { alreadySubscribed: true };
    }
    store.newsletterSubscribers.push({
      id: crypto.randomUUID(),
      email: normalized,
      created_at: new Date().toISOString(),
    });
    writeDevStore(store);
    return { alreadySubscribed: false };
  }

  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from("newsletter_subscribers")
    .select("id")
    .eq("email", normalized)
    .maybeSingle();
  if (existing) return { alreadySubscribed: true };
  await supabase.from("newsletter_subscribers").insert({ email: normalized });
  return { alreadySubscribed: false };
}
