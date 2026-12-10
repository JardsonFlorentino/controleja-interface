import type { CreditCard, CreateCreditCardDTO } from "../types/creditCard";
import { api } from "./api";

export const getCreditCards = async (): Promise<CreditCard[]> => {
  const response = await api.get<CreditCard[]>("/credit-cards");
  return response.data;
};

export const createCreditCard = async (
  data: CreateCreditCardDTO,
): Promise<CreditCard> => {
  const response = await api.post<CreditCard>("/credit-cards", {
    ...data,
    brand: data.brand ?? "visa",
  });
  return response.data;
};

export const updateCreditCard = async (
  id: string,
  data: CreateCreditCardDTO,
): Promise<CreditCard> => {
  const response = await api.put<CreditCard>(`/credit-cards/${id}`, {
    ...data,
    brand: data.brand ?? "visa",
  });
  return response.data;
};

export const deleteCreditCard = async (id: string): Promise<void> => {
  await api.delete(`/credit-cards/${id}`);
};

export const payCardInvoice = async (
  id: string,
  month: number,
  year: number,
  bankAccountId?: string,
): Promise<void> => {
  await api.patch(`/credit-cards/${id}/pay-invoice`, {
    month,
    year,
    ...(bankAccountId ? { bankAccountId } : {}),
  });
};
