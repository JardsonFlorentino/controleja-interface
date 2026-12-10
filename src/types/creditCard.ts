export type CardBrand = "visa" | "mastercard" | "elo" | "amex" | "hipercard" | "other";

export const CARD_BRAND_LABELS: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  elo: "Elo",
  amex: "Amex",
  hipercard: "Hipercard",
  other: "Outra",
};

export interface CreditCard {
  id: string;
  name: string;
  lastDigits: string;
  brand: CardBrand;
  color: string;
  limit: number;
  usedLimit: number;
  availableLimit?: number;
  initialUsedLimit?: number;
  closingDay: number;
  dueDay: number;
}

export interface CreateCreditCardDTO {
  name: string;
  lastDigits: string;
  brand?: CardBrand;
  color: string;
  limit: number;
  availableLimit?: number;
  closingDay: number;
  dueDay: number;
}
