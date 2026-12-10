import type { CreditCard } from "../types/creditCard";
import CardBrandLogo from "./CardBrandLogo";

interface CreditCardBadgeProps {
  card: Pick<CreditCard, "name" | "lastDigits" | "color" | "brand">;
  className?: string;
}

const CreditCardBadge = ({ card, className = "" }: CreditCardBadgeProps) => (
  <span
    className={`inline-flex max-w-full items-center gap-2 rounded-full border bg-gray-800 px-2.5 py-1 text-xs text-gray-100 ${className}`}
    style={{
      borderColor: `color-mix(in srgb, ${card.color} 38%, transparent)`,
    }}
  >
    <span
      className="h-5 w-1 shrink-0 rounded-full"
      style={{ background: `linear-gradient(135deg, ${card.color}, #111827)` }}
      aria-hidden="true"
    />
    <CardBrandLogo brand={card.brand ?? "visa"} size="sm" />
    <span className="truncate">
      {card.name} •••• {card.lastDigits}
    </span>
  </span>
);

export default CreditCardBadge;
