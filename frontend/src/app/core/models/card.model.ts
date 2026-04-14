export interface CreditCard {
  id: string;
  name: string;
  closingDay: number;
  dueDay: number;
  creditLimit: number;
}

export interface CardPurchase {
  id: string;
  cardId: string;
  description: string;
  totalAmount: number;
  installmentsCount: number;
  purchaseDate: string;
  categoryId: string | null;
}

export interface InstallmentLine {
  id: string;
  purchaseId: string;
  description: string;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  paid: boolean;
  categoryId: string | null;
}

export interface FaturaResponse {
  cardId: string;
  year: number;
  month: number;
  totalAmount: number;
  dueDate: string;
  installments: InstallmentLine[];
}

export interface FaturaHistoryItem {
  year: number;
  month: number;
  totalAmount: number;
  paid: boolean;
}

export interface CreateCardRequest {
  name: string;
  closingDay: number;
  dueDay: number;
  creditLimit: number;
}

export interface CreatePurchaseRequest {
  cardId: string;
  categoryId: string | null;
  totalAmount: number;
  description: string;
  purchaseDate: string;
  installmentsCount: number;
}
