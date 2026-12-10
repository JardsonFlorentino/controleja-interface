import { CARD_BRAND_LABELS, type CardBrand } from "../types/creditCard";

interface CardBrandLogoProps {
  brand: CardBrand;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "gap-1.5 px-2 py-1 text-[10px]",
  md: "gap-2 px-2.5 py-1.5 text-xs",
  lg: "gap-2 px-3 py-1.5 text-xs",
};

const iconSizes = {
  sm: "h-3.5 w-5",
  md: "h-4 w-5",
  lg: "h-5 w-6",
};

const CardBrandLogo = ({ brand, size = "md" }: CardBrandLogoProps) => (
  <span
    role="img"
    aria-label={`Bandeira ${CARD_BRAND_LABELS[brand]}`}
    className={`inline-flex shrink-0 items-center rounded-md border border-white/15 bg-slate-950/50 font-semibold leading-none text-white ${sizeClasses[size]}`}
  >
    <svg
      viewBox="0 0 24 18"
      fill="none"
      aria-hidden="true"
      className={iconSizes[size]}
    >
      <rect x="1" y="1" width="22" height="16" rx="3" fill="#CBD5E1" />
      <path d="M1 6h22v3H1z" fill="#334155" />
      <rect x="4" y="12" width="5" height="2" rx="1" fill="#64748B" />
    </svg>
    <span>{CARD_BRAND_LABELS[brand]}</span>
  </span>
);

export default CardBrandLogo;
