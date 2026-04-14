export interface ProjectionMonth {
  year: number;
  month: number;
  projectedBalance: number;
  recurringIncome: number;
  recurringExpense: number;
  cardBills: number;
}

export interface ProjectionResponse {
  currentBalance: number;
  months: ProjectionMonth[];
}

export interface BudgetCategory {
  id: string;
  categoryId: string;
  categoryName: string;
  limitAmount: number;
  spentAmount: number;
}

export interface BudgetCategoryRequest {
  categoryId: string;
  limitAmount: number;
}
