import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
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
    MatTableModule, MatSelectModule, MatFormFieldModule,
    DatePipe,
  ],
  template: `
    <div class="flex flex-col gap-4">

      <!-- Header -->
      <div class="flex items-center justify-between shrink-0">
        <div>
          <h1 class="text-2xl font-bold text-white">Transações</h1>
          <p class="text-sm text-white/50 mt-0.5">Gerencie suas receitas e despesas</p>
        </div>
        <button (click)="openCreateForm()"
                class="flex items-center gap-2 h-10 px-4 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-bold hover:opacity-90 transition-opacity">
          <span class="material-icons text-[16px]">add</span>
          Nova Transação
        </button>
      </div>

      <!-- Filtros + Resumo -->
      <div class="bg-[#2e3137] rounded-2xl px-5 py-3 flex gap-4 items-center flex-wrap">
        <mat-form-field appearance="outline" class="w-36" subscriptSizing="dynamic">
          <mat-label>Mês</mat-label>
          <mat-select [ngModel]="selectedMonth()" (ngModelChange)="selectedMonth.set($event); loadData()">
            @for (m of months; track m.value) {
              <mat-option [value]="m.value">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-28" subscriptSizing="dynamic">
          <mat-label>Ano</mat-label>
          <mat-select [ngModel]="selectedYear()" (ngModelChange)="selectedYear.set($event); loadData()">
            @for (y of years; track y) {
              <mat-option [value]="y">{{ y }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (summary()) {
          <div class="flex gap-6 ml-auto">
            <div class="text-center">
              <p class="text-[11px] text-white/40 uppercase tracking-wider">Receitas</p>
              <p class="text-sm font-bold text-[#00b934] mt-0.5">{{ fmt(summary()!.totalIncome) }}</p>
            </div>
            <div class="text-center">
              <p class="text-[11px] text-white/40 uppercase tracking-wider">Despesas</p>
              <p class="text-sm font-bold text-[#fb5d5d] mt-0.5">{{ fmt(summary()!.totalExpense) }}</p>
            </div>
            <div class="text-center">
              <p class="text-[11px] text-white/40 uppercase tracking-wider">Saldo</p>
              <p class="text-sm font-bold mt-0.5"
                 [class]="summary()!.balance >= 0 ? 'text-[#fff27a]' : 'text-[#fb5d5d]'">
                {{ fmt(summary()!.balance) }}
              </p>
            </div>
          </div>
        }
      </div>

      <!-- Tabela -->
      <div class="bg-[#2e3137] rounded-2xl overflow-hidden">
        @if (loading()) {
          <div class="p-12 text-center text-white/30">Carregando...</div>
        } @else if (transactions().length === 0) {
          <div class="p-12 text-center text-white/30 flex flex-col items-center gap-3">
            <span class="material-icons text-5xl opacity-20">receipt_long</span>
            <p>Nenhuma transação neste mês</p>
          </div>
        } @else {
          <table mat-table [dataSource]="transactions()" class="w-full">

            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef class="w-14"></th>
              <td mat-cell *matCellDef="let t" class="py-3">
                <div class="w-9 h-9 rounded-full flex items-center justify-center"
                     [class]="t.type === 'INCOME' ? 'bg-[#00b934]/15' : 'bg-[#fb5d5d]/15'">
                  <span class="material-icons text-[16px]"
                        [class]="t.type === 'INCOME' ? 'text-[#00b934]' : 'text-[#fb5d5d]'">
                    {{ t.type === 'INCOME' ? 'arrow_downward' : 'arrow_upward' }}
                  </span>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="description">
              <th mat-header-cell *matHeaderCellDef>Descrição</th>
              <td mat-cell *matCellDef="let t">
                <p class="font-semibold text-white text-sm">{{ t.description }}</p>
                <p class="text-xs text-white/40 mt-0.5">{{ getCategoryName(t.categoryId) }}</p>
              </td>
            </ng-container>

            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Data</th>
              <td mat-cell *matCellDef="let t" class="text-white/50 text-sm">
                {{ t.date | date:'dd/MM/yyyy' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef class="text-right">Valor</th>
              <td mat-cell *matCellDef="let t" class="text-right font-bold text-sm"
                  [class]="t.type === 'INCOME' ? 'text-[#00b934]' : 'text-[#fb5d5d]'">
                {{ t.type === 'INCOME' ? '+' : '-' }}{{ fmt(t.amount) }}
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="w-20"></th>
              <td mat-cell *matCellDef="let t">
                <button (click)="openEditForm(t)"
                        class="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:bg-white/5 hover:text-white/60 transition-all">
                  <span class="material-icons text-[16px]">edit</span>
                </button>
                <button (click)="deleteTransaction(t.id)"
                        class="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:bg-[#fb5d5d]/10 hover:text-[#fb5d5d] transition-all">
                  <span class="material-icons text-[16px]">delete</span>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>
        }
      </div>
    </div>
  `,
})
export class TransactionsListComponent implements OnInit, OnDestroy {
  private transactionService = inject(TransactionService);
  private categoryService    = inject(CategoryService);
  private dialog             = inject(MatDialog);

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

  fmt(v: number) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(v);
  }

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
