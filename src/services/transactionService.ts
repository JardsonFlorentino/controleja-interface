import type {
  CreateTransactionDTO,
  MonthlyItem,
  Transaction,
  TransactionFilter,
  TransactionSummary,
  UpdateTransactionDTO,
} from "../types/transactions";
import { api } from "./api";


export const getTransactions = async (filter?: Partial<TransactionFilter>): Promise<Transaction[]> => {

    const response = await api.get<Transaction[]>("/transactions", {
        params: filter,
    });
    return response.data;

}

export const getTransactionsSummary = async ( month: number, year: number): Promise<TransactionSummary> => {
    const response = await api.get<TransactionSummary>("/transactions/summary", {
        params: { month, year },
    });
    return response.data;
}

export const getHistoricalTransactions = async (
  month: number,
  year: number,
  months?: number,
): Promise<{ history: MonthlyItem[] }> => {
    const response = await api.get<{ history: MonthlyItem[] }>("/transactions/historical", {
        params: { month, year, months },
    });
    return response.data;
}

export const deleteTransaction = async (id: string): Promise<void> => {
    await api.delete(`/transactions/${id}`);
}

export const payTransaction = async (
    id: string,
    bankAccountId?: string,
): Promise<void> => {
    await api.patch(`/transactions/${id}/pay`, bankAccountId ? { bankAccountId } : {});
}

export const createTransaction = async (
  transactionData: CreateTransactionDTO,
): Promise<Transaction> => {
  const response = await api.post<Transaction>("/transactions", transactionData);

  return response.data;
};

export const updateTransaction = async (
  id: string,
  transactionData: UpdateTransactionDTO,
): Promise<Transaction> => {
  const response = await api.put<Transaction>(`/transactions/${id}`, transactionData);
  return response.data;
};