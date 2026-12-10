import type { Category, CategorySummary } from "./category";
import type { BankAccountType } from "./bankAccount";
import type { CardBrand } from "./creditCard";



export enum TransactionType {
    INCOME = 'income',
    EXPENSE = 'expense',
}

export type PaymentMethod = 'cash' | 'pix' | 'debit' | 'credit_card' | 'boleto';

export type TransactionStatus = 'paid' | 'pending';

export interface Transaction {
    id: string;
    userId: string;
    description: string;
    amount: number;
    date: string | Date;
    type: TransactionType;
    paymentMethod: PaymentMethod;
    status: TransactionStatus;
    dueDate?: string | Date | null;
    creditCardId?: string | null;
    installments?: number;
    installmentGroupId?: string | null;
    currentInstallment?: number;
    repeatMonths?: number;
    bankAccountId?: string | null;
    destinationBankAccountId?: string | null;
    isTransfer: boolean;
    bankAccount?: {
        id: string;
        name: string;
        type: BankAccountType;
        color: string;
    } | null;
    destinationBankAccount?: {
        id: string;
        name: string;
        type: BankAccountType;
        color: string;
    } | null;
    categoryId: string;
    category: Category;
    creditCard?: {
        id: string;
        name: string;
        lastDigits: string;
        brand: CardBrand;
        color: string;
    } | null;
    updatedAt: string | Date;
    createdAt: string | Date;
}


export interface TransactionFilter {
    month: number;
    year: number;
    categoryId: string;
    type?: TransactionType;
    status?: TransactionStatus;
    paymentMethod?: PaymentMethod;
    bankAccountId?: string;
}

export interface TransactionSummary {
  totalExpenses: number;
  totalIncomes: number;
  balance: number;
  previousBalance: number;
  monthResult: number;
  pendingExpenses: number;
  projectedBalance: number;
  totalBankBalance: number;
  expensesByCategory: CategorySummary[];
}

export interface MonthlyItem {
    name: string;
    expenses: number;
    income?: number;
    incomes?: number;

} 

export interface CreateTransactionDTO {
  description: string;
  amount: number;
  date: Date | string;
  categoryId: string;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  dueDate?: Date | string;
  creditCardId?: string;
  installments?: number;
  bankAccountId?: string;
  repeatMonths?: number;
}

export interface UpdateTransactionDTO {
  description: string;
  amount: number;
  date: Date | string;
  dueDate?: Date | string | null;
  categoryId: string;
  paymentMethod: PaymentMethod;
  bankAccountId?: string | null;
  creditCardId?: string | null;
  status: TransactionStatus;
}