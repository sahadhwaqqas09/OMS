import Link from "next/link";

interface BrandLogoProps {
  tone?: "dark" | "light";
  compact?: boolean;
  href?: string;
}

export function BrandLogo({ tone = "dark", compact = false, href = "/" }: BrandLogoProps) {
  const mainColor = tone === "light" ? "text-[#F5EBDD]" : "text-[#21102F]";
  const subColor = tone === "light" ? "text-[#C5A46D]" : "text-[#35134F]";
  const borderColor = tone === "light" ? "border-[#C5A46D]" : "border-[#35134F]";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 group focus:outline-none"
      aria-label="ONE MAN SHOW PERFUMES Home"
    >
      <span
        className={`inline-flex h-8 w-8 items-center justify-center border ${borderColor} text-[10px] font-serif-editorial tracking-[0.18em] ${mainColor} transition-colors group-hover:border-[#C5A46D]`}
        aria-hidden="true"
      >
        OMS
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif-editorial font-semibold tracking-[0.2em] uppercase ${
            compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"
          } ${mainColor}`}
        >
          ONE MAN SHOW
        </span>
        <span
          className={`mt-1 text-[9px] sm:text-[10px] font-medium tracking-[0.38em] uppercase ${subColor}`}
        >
          PERFUMES
        </span>
      </span>
    </Link>
  );
}
