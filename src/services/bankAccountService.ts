import type {
  BankAccount,
  CreateBankAccountDTO,
  TransferDTO,
} from "../types/bankAccount";
import { api } from "./api";

export const getBankAccounts = async (): Promise<BankAccount[]> => {
  const response = await api.get<BankAccount[]>("/bank-accounts");
  return response.data;
};

export const createBankAccount = async (
  data: CreateBankAccountDTO,
): Promise<BankAccount> => {
  const response = await api.post<BankAccount>("/bank-accounts", data);
  return response.data;
};

export const updateBankAccount = async (
  id: string,
  data: CreateBankAccountDTO,
): Promise<BankAccount> => {
  const response = await api.put<BankAccount>(`/bank-accounts/${id}`, data);
  return response.data;
};

export const deleteBankAccount = async (id: string): Promise<void> => {
  await api.delete(`/bank-accounts/${id}`);
};

export const transferBetweenAccounts = async (
  transfer: TransferDTO,
): Promise<void> => {
  await api.post("/bank-accounts/transfer", transfer);
};
