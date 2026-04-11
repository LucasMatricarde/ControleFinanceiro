import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { TransactionService } from '../../../core/services/transaction.service';
import { Category } from '../../../core/models/category.model';
import { Transaction } from '../../../core/models/transaction.model';

interface DialogData {
  transaction?: Transaction;
  categories: Category[];
}

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatDatepickerModule,
    MatNativeDateModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Editar Transação' : 'Nova Transação' }}</h2>

    <mat-dialog-content class="space-y-4 pt-4 min-w-96">
      <form [formGroup]="form" class="space-y-4">
        <!-- Tipo -->
        <div class="flex gap-3">
          <button type="button" class="flex-1 py-3 rounded-xl border-2 transition-colors font-medium text-sm"
                  [class]="form.get('type')?.value === 'EXPENSE'
                    ? 'border-red-500 bg-red-50 text-red-600'
                    : 'border-slate-200 text-slate-400 hover:border-slate-300'"
                  (click)="form.get('type')?.setValue('EXPENSE')">
            <mat-icon class="align-middle mr-1 text-base">arrow_upward</mat-icon>
            Despesa
          </button>
          <button type="button" class="flex-1 py-3 rounded-xl border-2 transition-colors font-medium text-sm"
                  [class]="form.get('type')?.value === 'INCOME'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
                    : 'border-slate-200 text-slate-400 hover:border-slate-300'"
                  (click)="form.get('type')?.setValue('INCOME')">
            <mat-icon class="align-middle mr-1 text-base">arrow_downward</mat-icon>
            Receita
          </button>
        </div>

        <!-- Descrição -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Descrição</mat-label>
          <input matInput formControlName="description" />
          @if (form.get('description')?.hasError('required')) {
            <mat-error>Descrição obrigatória</mat-error>
          }
        </mat-form-field>

        <!-- Valor -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Valor (R$)</mat-label>
          <input matInput formControlName="amount" type="number" min="0.01" step="0.01" />
          @if (form.get('amount')?.hasError('required')) {
            <mat-error>Valor obrigatório</mat-error>
          }
          @if (form.get('amount')?.hasError('min')) {
            <mat-error>Valor deve ser maior que zero</mat-error>
          }
        </mat-form-field>

        <!-- Data -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Data</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="date" />
          <mat-datepicker-toggle matIconSuffix [for]="picker" />
          <mat-datepicker #picker />
          @if (form.get('date')?.hasError('required')) {
            <mat-error>Data obrigatória</mat-error>
          }
        </mat-form-field>

        <!-- Categoria -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Categoria</mat-label>
          <mat-select formControlName="categoryId">
            <mat-option [value]="null">Sem categoria</mat-option>
            @for (cat of filteredCategories(); track cat.id) {
              <mat-option [value]="cat.id">
                <span class="inline-block w-3 h-3 rounded-full mr-2"
                      [style.background]="cat.color"></span>
                {{ cat.name }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (errorMessage()) {
          <div class="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 text-sm">
            {{ errorMessage() }}
          </div>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="gap-2 pb-4 pr-4">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary"
              [disabled]="form.invalid || saving()"
              (click)="save()">
        {{ saving() ? 'Salvando...' : (isEdit ? 'Salvar' : 'Criar') }}
      </button>
    </mat-dialog-actions>
  `,
})
export class TransactionFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private dialogRef = inject(MatDialogRef<TransactionFormComponent>);
  private data: DialogData = inject(MAT_DIALOG_DATA);

  saving = signal(false);
  errorMessage = signal('');

  isEdit = !!this.data.transaction;
  categories = this.data.categories;

  form = this.fb.group({
    type: ['EXPENSE', Validators.required],
    description: ['', [Validators.required, Validators.maxLength(255)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    date: [new Date(), Validators.required],
    categoryId: [null as string | null],
  });

  filteredCategories = signal<Category[]>([]);

  ngOnInit() {
    if (this.data.transaction) {
      const t = this.data.transaction;
      this.form.patchValue({
        type: t.type,
        description: t.description,
        amount: t.amount,
        date: new Date(t.date),
        categoryId: t.categoryId,
      });
    }
    this.updateFilteredCategories(true);
    this.form.get('type')?.valueChanges.subscribe(() => this.updateFilteredCategories(false));
  }

  updateFilteredCategories(isInit = false) {
    const type = this.form.get('type')?.value;
    this.filteredCategories.set(this.categories.filter(c => c.type === type));
    if (!isInit) {
      this.form.get('categoryId')?.setValue(null);
    }
  }

  save() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set('');

    const { type, description, amount, date, categoryId } = this.form.value;
    const dateStr = (date as Date).toISOString().split('T')[0];

    const obs = this.isEdit
      ? this.transactionService.update(this.data.transaction!.id, {
          categoryId: categoryId ?? null,
          amount: amount!,
          description: description!,
          date: dateStr,
        })
      : this.transactionService.create({
          categoryId: categoryId ?? null,
          type: type as 'INCOME' | 'EXPENSE',
          amount: amount!,
          description: description!,
          date: dateStr,
        });

    obs.subscribe({
      next: () => { this.saving.set(false); this.dialogRef.close(true); },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao salvar');
        this.saving.set(false);
      },
    });
  }
}
