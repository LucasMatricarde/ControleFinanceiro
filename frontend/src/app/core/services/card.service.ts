import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  CreditCard, CreateCardRequest, CreatePurchaseRequest,
  CardPurchase, FaturaResponse, FaturaHistoryItem
} from '../models/card.model';

@Injectable({ providedIn: 'root' })
export class CardService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/cards';

  getCards() {
    return this.http.get<CreditCard[]>(this.apiUrl);
  }

  createCard(request: CreateCardRequest) {
    return this.http.post<CreditCard>(this.apiUrl, request);
  }

  deleteCard(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  createPurchase(cardId: string, request: CreatePurchaseRequest) {
    return this.http.post<CardPurchase>(`${this.apiUrl}/${cardId}/purchases`, request);
  }

  getFatura(cardId: string, year: number, month: number) {
    const params = new HttpParams().set('year', year).set('month', month);
    return this.http.get<FaturaResponse>(`${this.apiUrl}/${cardId}/fatura`, { params });
  }

  getFaturaHistory(cardId: string) {
    return this.http.get<FaturaHistoryItem[]>(`${this.apiUrl}/${cardId}/fatura/history`);
  }
}
