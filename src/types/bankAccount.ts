export type BankAccountType = "checking" | "savings" | "wallet" | "investment";

export interface BankAccount {
  id: string;
  name: string;
  type: BankAccountType;
  initialBalance: number;
  currentBalance: number;
  color: string;
  userId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface CreateBankAccountDTO {
  name: string;
  type: BankAccountType;
  initialBalance: number;
  color: string;
}

export interface TransferDTO {
  bankAccountId: string;
  destinationBankAccountId: string;
  amount: number;
  date: string | Date;
  description?: string;
}
