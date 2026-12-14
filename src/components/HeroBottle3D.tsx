"use client";

import dynamic from "next/dynamic";

const HeroBottle3DCanvas = dynamic(() => import("./HeroBottle3DCanvas"), {
  ssr: false,
  loading: () => (
    <div className="relative flex h-full w-full items-center justify-center bg-[#F5EBDD]">
      <img
        src="/images/royal-oud-signature.jpg"
        alt="ONE MAN SHOW PERFUMES Signature Flacon"
        className="h-full w-full object-cover opacity-80"
      />
    </div>
  ),
});

export function HeroBottle3D() {
  return (
    <div className="relative h-[440px] w-full border border-[#C5A46D] bg-[#F5EBDD] sm:h-[540px] lg:h-[600px]">
      <HeroBottle3DCanvas />
    </div>
  );
}
