import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDialog } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { switchMap, takeUntil } from 'rxjs/operators';
import { forkJoin } from 'rxjs';
import { TransactionService } from '../../../core/services/transaction.service';
import { CategoryService } from '../../../core/services/category.service';
import { Transaction, MonthlySummary } from '../../../core/models/transaction.model';
import { Category } from '../../../core/models/category.model';
import { TransactionFormComponent } from '../transaction-form/transaction-form.component';

@Component({
  selector: 'app-transactions-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatFormFieldModule,
    DatePipe, CurrencyPipe,
  ],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-slate-800">Transações</h1>
          <p class="text-slate-500 text-sm mt-1">Gerencie suas receitas e despesas</p>
        </div>
        <button mat-flat-button color="primary" (click)="openCreateForm()">
          <mat-icon>add</mat-icon>
          Nova Transação
        </button>
      </div>

      <!-- Filtros -->
      <div class="bg-white rounded-2xl p-4 shadow-sm flex gap-4 items-center flex-wrap">
        <mat-form-field appearance="outline" class="w-36">
          <mat-label>Mês</mat-label>
          <mat-select [ngModel]="selectedMonth()" (ngModelChange)="selectedMonth.set($event); loadData()">
            @for (m of months; track m.value) {
              <mat-option [value]="m.value">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-28">
          <mat-label>Ano</mat-label>
          <mat-select [ngModel]="selectedYear()" (ngModelChange)="selectedYear.set($event); loadData()">
            @for (y of years; track y) {
              <mat-option [value]="y">{{ y }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (summary()) {
          <div class="flex gap-4 ml-auto">
            <div class="text-center">
              <p class="text-xs text-slate-500">Receitas</p>
              <p class="text-sm font-bold text-emerald-600">
                {{ summary()!.totalIncome | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
            <div class="text-center">
              <p class="text-xs text-slate-500">Despesas</p>
              <p class="text-sm font-bold text-red-500">
                {{ summary()!.totalExpense | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
            <div class="text-center">
              <p class="text-xs text-slate-500">Saldo</p>
              <p class="text-sm font-bold" [class]="summary()!.balance >= 0 ? 'text-primary-600' : 'text-red-500'">
                {{ summary()!.balance | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
          </div>
        }
      </div>

      <!-- Tabela -->
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
        @if (loading()) {
          <div class="p-12 text-center text-slate-400">Carregando...</div>
        } @else if (transactions().length === 0) {
          <div class="p-12 text-center text-slate-400">
            <mat-icon class="text-5xl mb-2 opacity-30">receipt_long</mat-icon>
            <p>Nenhuma transação neste mês</p>
          </div>
        } @else {
          <table mat-table [dataSource]="transactions()" class="w-full">
            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef class="w-12"></th>
              <td mat-cell *matCellDef="let t">
                <div class="w-8 h-8 rounded-full flex items-center justify-center"
                     [class]="t.type === 'INCOME' ? 'bg-emerald-100' : 'bg-red-100'">
                  <mat-icon class="text-base"
                            [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
                    {{ t.type === 'INCOME' ? 'arrow_downward' : 'arrow_upward' }}
                  </mat-icon>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="description">
              <th mat-header-cell *matHeaderCellDef>Descrição</th>
              <td mat-cell *matCellDef="let t">
                <p class="font-medium text-slate-800">{{ t.description }}</p>
                <p class="text-xs text-slate-400">{{ getCategoryName(t.categoryId) }}</p>
              </td>
            </ng-container>

            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Data</th>
              <td mat-cell *matCellDef="let t" class="text-slate-500 text-sm">
                {{ t.date | date:'dd/MM/yyyy' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef class="text-right">Valor</th>
              <td mat-cell *matCellDef="let t" class="text-right font-semibold"
                  [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
                {{ (t.type === 'INCOME' ? '+' : '-') }}{{ t.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="w-24"></th>
              <td mat-cell *matCellDef="let t">
                <button mat-icon-button (click)="openEditForm(t)">
                  <mat-icon class="text-slate-400">edit</mat-icon>
                </button>
                <button mat-icon-button (click)="deleteTransaction(t.id)">
                  <mat-icon class="text-slate-400">delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns" class="bg-slate-50"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"
                class="hover:bg-slate-50 transition-colors border-b border-slate-100"></tr>
          </table>
        }
      </div>
    </div>
  `,
})
export class TransactionsListComponent implements OnInit, OnDestroy {
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  private dialog = inject(MatDialog);
  transactions = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  summary = signal<MonthlySummary | null>(null);
  loading = signal(false);

  selectedMonth = signal(new Date().getMonth() + 1);
  selectedYear = signal(new Date().getFullYear());

  displayedColumns = ['type', 'description', 'date', 'amount', 'actions'];

  months = [
    { value: 1, label: 'Janeiro' }, { value: 2, label: 'Fevereiro' },
    { value: 3, label: 'Março' }, { value: 4, label: 'Abril' },
    { value: 5, label: 'Maio' }, { value: 6, label: 'Junho' },
    { value: 7, label: 'Julho' }, { value: 8, label: 'Agosto' },
    { value: 9, label: 'Setembro' }, { value: 10, label: 'Outubro' },
    { value: 11, label: 'Novembro' }, { value: 12, label: 'Dezembro' },
  ];

  years = [2024, 2025, 2026, 2027];

  private destroy$ = new Subject<void>();
  private filterChange$ = new Subject<{ month: number; year: number }>();

  ngOnInit() {
    this.filterChange$
      .pipe(
        switchMap(({ month, year }) => {
          this.loading.set(true);
          return forkJoin({
            transactions: this.transactionService.getByMonthYear(month, year),
            summary: this.transactionService.getMonthlySummary(month, year),
          });
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: ({ transactions, summary }) => {
          this.transactions.set(transactions);
          this.summary.set(summary);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });

    this.loadCategories();
    this.loadData();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData() {
    this.filterChange$.next({ month: this.selectedMonth(), year: this.selectedYear() });
  }

  loadCategories() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });
  }

  getCategoryName(categoryId: string | null): string {
    if (!categoryId) return 'Sem categoria';
    return this.categories().find(c => c.id === categoryId)?.name ?? 'Sem categoria';
  }

  openCreateForm() {
    const ref = this.dialog.open(TransactionFormComponent, {
      data: { categories: this.categories() },
    });
    ref.afterClosed().subscribe(result => { if (result) this.loadData(); });
  }

  openEditForm(transaction: Transaction) {
    const ref = this.dialog.open(TransactionFormComponent, {
      data: { transaction, categories: this.categories() },
    });
    ref.afterClosed().subscribe(result => { if (result) this.loadData(); });
  }

  deleteTransaction(id: string) {
    if (!confirm('Excluir esta transação?')) return;
    this.transactionService.delete(id).subscribe({ next: () => this.loadData() });
  }
}
