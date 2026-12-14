# ONE MAN SHOW PERFUMES

Full-stack luxury perfume e-commerce platform and separate administrator console for **ONE MAN SHOW PERFUMES**.

## Architecture

- **Framework**: Next.js App Router (TypeScript, Tailwind CSS)
- **3D Experience**: Three.js with optimized GLB flacon model (`public/models/one-man-show-bottle.glb`), physical glass refraction, studio lighting, OrbitControls drag/touch rotation, and WebGL/reduced-motion fallbacks.
- **Database & Storage**: Supabase PostgreSQL (`supabase/migrations/001_initial_schema.sql` + `supabase/seed.sql`) and Supabase Storage (`product-images` bucket) with server-side service-role access and strict Row Level Security.
- **Safe Development Mode**: When API credentials are not yet configured in `.env.local`, the application runs safely in development mode without faking Razorpay payments, Delhivery shipments, or OTP verification.
- **Payments**: Razorpay server-side order creation, HMAC-SHA256 payment signature verification, and webhook verification.
- **Delivery**: Official Delhivery API integration (PIN code serviceability, rate lookup, shipment manifest, tracking sync, cancellation) plus manual fallback.
- **Post-Payment Receipts**: Downloadable PDF receipt (`jspdf`), WhatsApp Business API delivery, and Email PDF attachment delivery.
- **Admin Security**: Separate `/admin` route group protected by server-side signed HTTP-only sessions, scrypt password hashing, audit logging, and OTP verification for Store Information changes.

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials for Supabase, Razorpay, Delhivery, OTP/SMS, Email, and WhatsApp Business API.

3. **Initialize Supabase Database**:
   Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor, followed by `supabase/seed.sql` to populate initial categories, products, multi-volume pricing, and store defaults.

4. **Run the application**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`. Visit `/admin/login` (via the discreet `Admin Login` link in the footer) to create your initial owner administrator account.
