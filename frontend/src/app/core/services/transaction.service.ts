import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Transaction, CreateTransactionRequest, UpdateTransactionRequest, MonthlySummary
} from '../models/transaction.model';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/transactions';

  getByMonthYear(month: number, year: number) {
    const params = new HttpParams().set('month', month).set('year', year);
    return this.http.get<Transaction[]>(this.apiUrl, { params });
  }

  getRecent(limit = 10) {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<Transaction[]>(`${this.apiUrl}/recent`, { params });
  }

  getMonthlySummary(month: number, year: number) {
    const params = new HttpParams().set('month', month).set('year', year);
    return this.http.get<MonthlySummary>(`${this.apiUrl}/summary`, { params });
  }

  create(request: CreateTransactionRequest) {
    return this.http.post<Transaction>(this.apiUrl, request);
  }

  update(id: string, request: UpdateTransactionRequest) {
    return this.http.put<Transaction>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
