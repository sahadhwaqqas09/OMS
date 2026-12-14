-- ==============================================================================
-- ONE MAN SHOW PERFUMES - INITIAL SEED DATA FOR SUPABASE
-- ==============================================================================
-- Run after 001_initial_schema.sql to populate categories, signature fragrances,
-- multi-volume pricing, inventory records, sample discount codes, and store defaults.
-- ==============================================================================

INSERT INTO public.store_settings (
  singleton_key,
  store_name,
  business_address,
  city,
  state,
  pin_code,
  contact_mobile,
  whatsapp_number,
  contact_email,
  support_info,
  business_hours,
  google_maps_link,
  instagram_url,
  facebook_url,
  twitter_url,
  hero_headline,
  hero_subheadline,
  standard_delivery_fee_inr,
  free_shipping_threshold_inr
) VALUES (
  'primary',
  'ONE MAN SHOW PERFUMES',
  'Suite 14, Heritage Arcade, Linking Road, Bandra West',
  'Mumbai',
  'Maharashtra',
  '400050',
  '+91 98200 00100',
  '+91 98200 00100',
  'concierge@onemanshowperfumes.com',
  'Private fragrance consultations and order concierge available Monday through Saturday.',
  'Monday – Saturday, 10:00 AM – 7:30 PM IST',
  'https://maps.google.com/?q=Bandra+West+Mumbai+400050',
  'https://instagram.com/onemanshowperfumes',
  'https://facebook.com/onemanshowperfumes',
  'https://x.com/onemanshowscent',
  'SCENT IS YOUR SIGNATURE.',
  'Discover fragrances that leave an impression long after you''ve left the room.',
  150,
  4500
) ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.product_categories (name, slug, fragrance_family, description, display_order) VALUES
  ('Royal Oud & Woods', 'royal-oud-woods', 'Woody', 'Architectural cedar, aged agarwood, and smoky vetiver compositions.', 1),
  ('Velvet Amber', 'velvet-amber', 'Amber', 'Resinous labdanum, warm benzoin, and golden ambergris accords.', 2),
  ('Azure & Mineral', 'azure-mineral', 'Aquatic', 'Crisp coastal bergamot, mineral sea salt, and cool slate.', 3),
  ('Nocturne Oriental', 'nocturne-oriental', 'Oriental', 'Spiced saffron, dark iris, and nocturnal incense.', 4),
  ('Botanical Citrus', 'botanical-citrus', 'Citrus', 'Sun-warmed Calabrian bergamot, bitter neroli, and petitgrain.', 5),
  ('Atelier Florals', 'atelier-florals', 'Floral', 'Velvet Damask rose, Tuscan orris butter, and night-blooming jasmine.', 6),
  ('Crisp Fresh', 'crisp-fresh', 'Fresh', 'White tea, crushed cardamom, and clean linen musk.', 7),
  ('Reserve Gourmand', 'reserve-gourmand', 'Gourmand', 'Roasted tonka bean, dark cacao husk, and Madagascar bourbon vanilla.', 8)
ON CONFLICT (slug) DO NOTHING;

-- Insert sample flagship fragrances
WITH cat AS (
  SELECT id, fragrance_family FROM public.product_categories
)
INSERT INTO public.products (
  name, slug, brand, category_id, fragrance_family, short_description, description,
  top_notes, heart_notes, base_notes, concentration,
  is_featured, is_best_seller, is_new_arrival, is_published, popularity_score
) VALUES
(
  'Sovereign Oud Reserve',
  'sovereign-oud-reserve',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Woody' LIMIT 1),
  'Woody',
  'Smoked agarwood and Atlas cedarwood layered over dark leather and black pepper.',
  'Composed in small numbered batches, Sovereign Oud Reserve opens with dry Tellicherry black pepper and crushed cardamom before settling into heartwood of Atlas cedar and vintage Assam agarwood. An unmistakable presence crafted for evening wear.',
  ARRAY['Black Pepper', 'Cardamom', 'Bergamot Zest'],
  ARRAY['Assam Agarwood', 'Atlas Cedarwood', 'Clary Sage'],
  ARRAY['Smoked Leather', 'Haitian Vetiver', 'Labdanum'],
  'Extrait de Parfum',
  TRUE, TRUE, FALSE, TRUE, 98
),
(
  'Velvet Amber Elixir',
  'velvet-amber-elixir',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Amber' LIMIT 1),
  'Amber',
  'Molten golden labdanum, Siam benzoin, and spiced saffron on warm sandalwood.',
  'Velvet Amber Elixir captures the stillness of twilight in rich resinous warmth. Kashmiri saffron threads ignite over honeyed benzoin tears and aged Mysore sandalwood, leaving a deeply enveloping trail.',
  ARRAY['Kashmiri Saffron', 'Bitter Orange', 'Pink Pepper'],
  ARRAY['Golden Labdanum', 'Turkish Rose', 'Myrrh'],
  ARRAY['Siam Benzoin', 'Mysore Sandalwood', 'Ambergris Accord'],
  'Extrait de Parfum',
  TRUE, TRUE, FALSE, TRUE, 95
),
(
  'Azure Obsidian Mist',
  'azure-obsidian-mist',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Aquatic' LIMIT 1),
  'Aquatic',
  'Cool mineral sea spray, Calabrian bergamot, and white driftwood.',
  'Architectural freshness distilled without sweetness. Azure Obsidian Mist contrasts crisp Atlantic mineral salt and cold juniper berry with sun-bleached driftwood and clean ambroxan.',
  ARRAY['Calabrian Bergamot', 'Juniper Berry', 'Sea Salt'],
  ARRAY['Cypress Leaf', 'Blue Rosemary', 'Mineral Slate'],
  ARRAY['White Driftwood', 'Ambroxan', 'Oakmoss'],
  'Eau de Parfum Intense',
  TRUE, FALSE, TRUE, TRUE, 89
),
(
  'Nocturne Iris Absolu',
  'nocturne-iris-absolu',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Oriental' LIMIT 1),
  'Oriental',
  'Powdery Florentine orris butter, dark plum, and smoky frankincense.',
  'A study in chiaroscuro. Aged Tuscan iris rhizomes meet velvety dark plum and Somalian olibanum resin, finished with a dry veil of suede and roasted tonka.',
  ARRAY['Dark Plum', 'Elemi Resin', 'Coriander Seed'],
  ARRAY['Florentine Orris Butter', 'Night Jasmine', 'Somalian Incense'],
  ARRAY['Black Suede', 'Roasted Tonka', 'Patchouli Heart'],
  'Extrait de Parfum',
  TRUE, TRUE, TRUE, TRUE, 92
),
(
  'Bergamot Royale',
  'bergamot-royale',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Citrus' LIMIT 1),
  'Citrus',
  'First-press Reggio bergamot, Tunisian neroli, and crisp green vetiver.',
  'Luminous and composed, Bergamot Royale celebrates bright Mediterranean citrus rind anchored by neroli blossom and dry bourbon vetiver for enduring daytime poise.',
  ARRAY['Reggio Bergamot', 'Mandarin Petitgrain', 'Yuzu Peel'],
  ARRAY['Tunisian Neroli', 'White Ginger', 'Green Fig Leaf'],
  ARRAY['Bourbon Vetiver', 'White Cedar', 'Skin Musk'],
  'Eau de Parfum',
  FALSE, TRUE, FALSE, TRUE, 86
),
(
  'Damask Velvet Rose',
  'damask-velvet-rose',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Floral' LIMIT 1),
  'Floral',
  'Spiced Damask rose petals, dark clove bud, and cashmere woods.',
  'Far from delicate, Damask Velvet Rose presents the thorn and the velvet petal together—steeped in clove, pink peppercorn, and rich guaiac wood.',
  ARRAY['Pink Peppercorn', 'Clove Bud', 'Red Mandarin'],
  ARRAY['Damask Rose', 'Geranium Bourbon', 'Violet Leaf'],
  ARRAY['Guaiac Wood', 'Cashmere Musk', 'Patchouli'],
  'Extrait de Parfum',
  FALSE, FALSE, TRUE, TRUE, 84
),
(
  'Silver Cardamom Fresh',
  'silver-cardamom-fresh',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Fresh' LIMIT 1),
  'Fresh',
  'Crushed green cardamom, silver sage, and iced white tea.',
  'Tailored minimalism in liquid form. Crisp green cardamom pods and silver clary sage glide over steamed white tea leaves and translucent cedar.',
  ARRAY['Green Cardamom', 'Crushed Mint', 'Lemon Verbena'],
  ARRAY['White Tea', 'Silver Sage', 'Lavender'],
  ARRAY['Virginia Cedar', 'Clean Musk', 'Vetiver Root'],
  'Eau de Parfum',
  FALSE, FALSE, TRUE, TRUE, 80
),
(
  'Noir Tonka Cacao',
  'noir-tonka-cacao',
  'ONE MAN SHOW PERFUMES',
  (SELECT id FROM cat WHERE fragrance_family = 'Gourmand' LIMIT 1),
  'Gourmand',
  'Bitter roasted cacao nibs, smoky vanilla pod, and Venezuelan tonka.',
  'A refined, adult gourmand stripped of cloying sugar. Dark roasted cacao husk and dry tobacco leaf melt into smoked Madagascar vanilla and toasted tonka bean.',
  ARRAY['Roasted Coffee', 'Bitter Almond', 'Nutmeg'],
  ARRAY['Dark Cacao Nib', 'Tobacco Leaf', 'Cinnamon Bark'],
  ARRAY['Venezuelan Tonka', 'Smoked Vanilla Pod', 'Sandalwood'],
  'Extrait de Parfum',
  FALSE, TRUE, FALSE, TRUE, 90
)
ON CONFLICT (slug) DO NOTHING;

-- Add primary images pointing to local luxury studio assets (replace/upload via Admin anytime)
INSERT INTO public.product_images (product_id, image_url, alt_text, is_primary, sort_order)
SELECT id,
  CASE slug
    WHEN 'sovereign-oud-reserve' THEN '/images/royal-oud-signature.jpg'
    WHEN 'velvet-amber-elixir' THEN '/images/velvet-amber-elixir.jpg'
    WHEN 'azure-obsidian-mist' THEN '/images/azure-obsidian-mist.jpg'
    WHEN 'nocturne-iris-absolu' THEN '/images/nocturne-iris-absolu.jpg'
    WHEN 'bergamot-royale' THEN '/images/azure-obsidian-mist.jpg'
    WHEN 'damask-velvet-rose' THEN '/images/nocturne-iris-absolu.jpg'
    WHEN 'silver-cardamom-fresh' THEN '/images/royal-oud-signature.jpg'
    ELSE '/images/velvet-amber-elixir.jpg'
  END,
  name || ' by ONE MAN SHOW PERFUMES',
  TRUE,
  0
FROM public.products
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = public.products.id
);

-- Add independent multi-volume pricing for every product (30 ml, 50 ml, 100 ml)
INSERT INTO public.product_volumes (product_id, volume_ml, volume_label, price_inr, sku, stock_quantity, is_available, sort_order)
SELECT p.id, v.ml, v.ml || ' ml',
  CASE
    WHEN v.ml = 30 THEN 2200 + (p.popularity_score % 5) * 200
    WHEN v.ml = 50 THEN 3600 + (p.popularity_score % 5) * 300
    ELSE 5800 + (p.popularity_score % 5) * 400
  END,
  UPPER(REPLACE(LEFT(p.slug, 8), '-', '')) || '-' || v.ml || 'ML',
  CASE WHEN v.ml = 100 THEN 12 WHEN v.ml = 50 THEN 18 ELSE 24 END,
  TRUE,
  v.ord
FROM public.products p
CROSS JOIN (VALUES (30, 1), (50, 2), (100, 3)) AS v(ml, ord)
ON CONFLICT (product_id, volume_ml) DO NOTHING;

-- Sync inventory table with volumes
INSERT INTO public.inventory (product_id, volume_id, stock_quantity, low_stock_threshold, last_restocked_at)
SELECT pv.product_id, pv.id, pv.stock_quantity, 5, NOW()
FROM public.product_volumes pv
ON CONFLICT (volume_id) DO NOTHING;

-- Sample active discount code
INSERT INTO public.discounts (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, is_active)
VALUES ('SIGNATURE10', '10% courtesy privilege on orders above ₹3,000', 'percentage', 10, 3000, 1500, TRUE)
ON CONFLICT (code) DO NOTHING;
