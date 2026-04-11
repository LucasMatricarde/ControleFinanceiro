import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { TransactionService } from '../../core/services/transaction.service';
import { CategoryService } from '../../core/services/category.service';
import { AuthService } from '../../core/auth/auth.service';
import { Transaction, MonthlySummary } from '../../core/models/transaction.model';
import { Category } from '../../core/models/category.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <!-- Saudação -->
      <div>
        <h1 class="text-2xl font-bold text-slate-800">
          Olá, {{ firstName }}!
        </h1>
        <p class="text-slate-500 text-sm mt-1">
          {{ currentMonthLabel }} {{ currentYear }}
        </p>
      </div>

      <!-- Cards de resumo -->
      @if (summary()) {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- Receitas -->
          <div class="bg-white rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <p class="text-sm font-medium text-slate-500">Receitas</p>
              <div class="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                <mat-icon class="text-emerald-600">arrow_downward</mat-icon>
              </div>
            </div>
            <p class="text-2xl font-bold text-emerald-600">
              {{ summary()!.totalIncome | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </p>
          </div>

          <!-- Despesas -->
          <div class="bg-white rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <p class="text-sm font-medium text-slate-500">Despesas</p>
              <div class="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <mat-icon class="text-red-500">arrow_upward</mat-icon>
              </div>
            </div>
            <p class="text-2xl font-bold text-red-500">
              {{ summary()!.totalExpense | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </p>
          </div>

          <!-- Saldo -->
          <div class="bg-white rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <p class="text-sm font-medium text-slate-500">Saldo do Mês</p>
              <div class="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                <mat-icon class="text-primary-600">account_balance_wallet</mat-icon>
              </div>
            </div>
            <p class="text-2xl font-bold"
               [class]="summary()!.balance >= 0 ? 'text-primary-600' : 'text-red-500'">
              {{ summary()!.balance | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </p>
          </div>
        </div>
      } @else {
        <div class="grid grid-cols-3 gap-4">
          @for (i of [1,2,3]; track i) {
            <div class="bg-white rounded-2xl p-6 shadow-sm h-32 animate-pulse bg-slate-100"></div>
          }
        </div>
      }

      <!-- Últimas transações -->
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div class="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 class="text-base font-semibold text-slate-700">Últimas Transações</h2>
          <a routerLink="/transactions"
             class="text-sm text-primary-600 hover:text-primary-700 font-medium">
            Ver todas
          </a>
        </div>

        @if (recentTransactions().length === 0 && !loadingTransactions()) {
          <div class="p-12 text-center text-slate-400">
            <mat-icon class="text-5xl mb-2 opacity-30">receipt_long</mat-icon>
            <p>Nenhuma transação ainda</p>
            <a routerLink="/transactions" class="mt-3 inline-block">
              <button mat-stroked-button color="primary" class="mt-3">
                Adicionar primeira transação
              </button>
            </a>
          </div>
        }

        @for (t of recentTransactions(); track t.id) {
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-50 hover:bg-slate-50">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                   [class]="t.type === 'INCOME' ? 'bg-emerald-100' : 'bg-red-100'">
                <mat-icon class="text-base"
                          [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
                  {{ t.type === 'INCOME' ? 'arrow_downward' : 'arrow_upward' }}
                </mat-icon>
              </div>
              <div>
                <p class="font-medium text-slate-800 text-sm">{{ t.description }}</p>
                <p class="text-xs text-slate-400">
                  {{ getCategoryName(t.categoryId) }} · {{ t.date | date:'dd/MM' }}
                </p>
              </div>
            </div>
            <span class="font-semibold text-sm"
                  [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
              {{ t.type === 'INCOME' ? '+' : '-' }}{{ t.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </span>
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  authService = inject(AuthService);

  summary = signal<MonthlySummary | null>(null);
  recentTransactions = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  loadingTransactions = signal(true);

  currentMonth = new Date().getMonth() + 1;
  currentYear = new Date().getFullYear();

  monthNames = [
    'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
    'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
  ];

  get currentMonthLabel() { return this.monthNames[this.currentMonth - 1]; }
  get firstName() { return this.authService.currentUser()?.name?.split(' ')[0] ?? ''; }

  ngOnInit() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });
    this.transactionService.getMonthlySummary(this.currentMonth, this.currentYear).subscribe({
      next: (s) => this.summary.set(s),
    });
    this.transactionService.getRecent(8).subscribe({
      next: (t) => { this.recentTransactions.set(t); this.loadingTransactions.set(false); },
      error: () => this.loadingTransactions.set(false),
    });
  }

  getCategoryName(categoryId: string | null): string {
    if (!categoryId) return 'Sem categoria';
    return this.categories().find(c => c.id === categoryId)?.name ?? 'Sem categoria';
  }
}
