import { Cpu, Wifi } from "lucide-react";
import type { CardBrand } from "../types/creditCard";
import { usePrivacy } from "../context/usePrivacy";
import { formatCurrencyWithPrivacy } from "../utils/formatter";
import CardBrandLogo from "./CardBrandLogo";

interface CreditCardVisualProps {
  name: string;
  lastDigits: string;
  brand: CardBrand;
  color: string;
  closingDay: number;
  dueDay: number;
  limit: number;
  usedLimit?: number;
  className?: string;
}

const CreditCardVisual = ({
  name,
  lastDigits,
  brand,
  color,
  closingDay,
  dueDay,
  limit,
  usedLimit = 0,
  className = "",
}: CreditCardVisualProps) => {
  const { hideValues } = usePrivacy();
  const usage = limit > 0 ? Math.max(0, Math.min((usedLimit / limit) * 100, 100)) : 0;
  const maskedDigits = lastDigits.padStart(4, "•");
  const availableLimit = Math.max(limit - usedLimit, 0);

  return (
    <article
      className={`relative isolate aspect-[1.6/1] w-full overflow-hidden rounded-2xl p-5 text-white shadow-xl ${className}`}
      style={{ background: `linear-gradient(135deg, ${color}, #111827)` }}
      aria-label={`Cartão ${name || "novo cartão"}`}
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-white/20 via-transparent to-black/30" />

      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-white/70">ControleFin</p>
          <p className="mt-1 truncate text-lg font-semibold">{name || "Nome do cartão"}</p>
        </div>
        <Wifi className="h-6 w-6 rotate-90 text-white/80" aria-label="Pagamento por aproximação" />
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div
          className="relative flex h-9 w-12 items-center justify-center overflow-hidden rounded-md border border-amber-100/60 bg-gradient-to-br from-amber-100 via-yellow-400 to-amber-700 text-amber-950 shadow-inner"
          aria-hidden="true"
        >
          <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
            <span className="border-b border-r border-amber-950/25" />
            <span className="border-b border-amber-950/25" />
            <span className="border-r border-amber-950/25" />
            <span />
          </div>
          <Cpu className="relative h-6 w-6" />
        </div>
        <p className="font-mono text-lg tracking-wider text-white/85">
          •••• &nbsp;•••• &nbsp;•••• &nbsp;
          <span className="font-bold text-white">{maskedDigits}</span>
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-white/80">
        <span>Fech. dia {closingDay} • Venc. dia {dueDay}</span>
        <span>Limite usado {usage.toFixed(0)}%</span>
      </div>

      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/25">
        <div
          className="h-full rounded-full bg-white/90 transition-[width]"
          style={{ width: `${usage}%` }}
        />
      </div>

      <div className="mt-1 flex items-end justify-between gap-3 text-[11px] text-white/75">
        <div className="min-w-0 space-y-0.5">
          <p>Usado {formatCurrencyWithPrivacy(usedLimit, hideValues)}</p>
          <p>Disponível {formatCurrencyWithPrivacy(availableLimit, hideValues)}</p>
        </div>
        <CardBrandLogo brand={brand ?? "visa"} size="lg" />
      </div>
    </article>
  );
};

export default CreditCardVisual;
