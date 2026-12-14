import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ONE MAN SHOW PERFUMES | Niche Luxury Fragrance House",
  description:
    "Discover fragrances that leave an impression long after you've left the room. Small-batch luxury extraits de parfum by ONE MAN SHOW PERFUMES.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#FFFDF8] text-[#211C24] antialiased selection:bg-[#35134F] selection:text-[#F5EBDD]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
