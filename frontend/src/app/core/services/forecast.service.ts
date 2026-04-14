import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BudgetCategory, BudgetCategoryRequest, ProjectionResponse } from '../models/forecast.model';

@Injectable({ providedIn: 'root' })
export class ForecastService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/forecasts';

  getProjection() {
    return this.http.get<ProjectionResponse>(`${this.apiUrl}/projection`);
  }

  getBudgets(month?: number, year?: number) {
    let params = new HttpParams();
    if (month) params = params.set('month', month);
    if (year) params = params.set('year', year);
    return this.http.get<BudgetCategory[]>(`${this.apiUrl}/budgets`, { params });
  }

  saveBudget(request: BudgetCategoryRequest) {
    return this.http.post<BudgetCategory>(`${this.apiUrl}/budgets`, request);
  }

  deleteBudget(categoryId: string) {
    return this.http.delete<void>(`${this.apiUrl}/budgets/${categoryId}`);
  }
}
