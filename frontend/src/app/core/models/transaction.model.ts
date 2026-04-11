export type TransactionType = 'INCOME' | 'EXPENSE';

export interface Transaction {
  id: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  date: string; // ISO date 'YYYY-MM-DD'
  imported: boolean;
}

export interface CreateTransactionRequest {
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
}

export interface UpdateTransactionRequest {
  categoryId: string | null;
  amount: number;
  description: string;
  date: string;
}

export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}
