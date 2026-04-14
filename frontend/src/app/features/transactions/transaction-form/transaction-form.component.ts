import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TransactionService } from '../../../core/services/transaction.service';
import { CardService } from '../../../core/services/card.service';
import { CreditCard } from '../../../core/models/card.model';
import { Category } from '../../../core/models/category.model';
import { Transaction } from '../../../core/models/transaction.model';

interface DialogData {
  transaction?: Transaction;
  categories: Category[];
}

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="flex flex-col">

      <!-- Header -->
      <div class="flex items-center justify-between px-6 pt-6 pb-4 border-b border-white/10">
        <h2 class="text-base font-bold text-white">{{ isEdit ? 'Editar Transação' : 'Nova Transação' }}</h2>
        <button mat-dialog-close
                class="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:bg-white/10 hover:text-white transition-all">
          <span class="material-icons text-[18px]">close</span>
        </button>
      </div>

      <!-- Content -->
      <div mat-dialog-content class="px-6 py-5 flex flex-col gap-4 min-w-[380px]">
        <form [formGroup]="form" class="flex flex-col gap-4">

          <!-- Tipo -->
          <div class="flex gap-3">
            <button type="button"
                    class="flex-1 py-2.5 rounded-xl border-2 transition-all font-semibold text-sm flex items-center justify-center gap-2"
                    [class]="form.get('type')?.value === 'EXPENSE'
                      ? 'border-[#fb5d5d] bg-[#fb5d5d]/10 text-[#fb5d5d]'
                      : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'"
                    (click)="form.get('type')?.setValue('EXPENSE')">
              <span class="material-icons text-[16px]">arrow_upward</span>
              Despesa
            </button>
            <button type="button"
                    class="flex-1 py-2.5 rounded-xl border-2 transition-all font-semibold text-sm flex items-center justify-center gap-2"
                    [class]="form.get('type')?.value === 'INCOME'
                      ? 'border-[#00b934] bg-[#00b934]/10 text-[#00b934]'
                      : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'"
                    (click)="form.get('type')?.setValue('INCOME')">
              <span class="material-icons text-[16px]">arrow_downward</span>
              Receita
            </button>
          </div>

          <!-- Descrição -->
          <div class="flex flex-col gap-1.5">
            <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Descrição</label>
            <input formControlName="description" type="text"
                   placeholder="Ex: Supermercado"
                   class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 outline-none focus:border-[#fff27a]/50 transition-colors" />
            @if (form.get('description')?.touched && form.get('description')?.hasError('required')) {
              <p class="text-[#fb5d5d] text-xs">Descrição obrigatória</p>
            }
          </div>

          <!-- Valor -->
          <div class="flex flex-col gap-1.5">
            <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Valor (R$)</label>
            <input formControlName="amount" type="number" min="0.01" step="0.01"
                   placeholder="0,00"
                   class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 outline-none focus:border-[#fff27a]/50 transition-colors" />
            @if (form.get('amount')?.touched && form.get('amount')?.hasError('required')) {
              <p class="text-[#fb5d5d] text-xs">Valor obrigatório</p>
            }
            @if (form.get('amount')?.touched && form.get('amount')?.hasError('min')) {
              <p class="text-[#fb5d5d] text-xs">Valor deve ser maior que zero</p>
            }
          </div>

          <!-- Data -->
          <div class="flex flex-col gap-1.5">
            <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Data</label>
            <input formControlName="date" type="date"
                   class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#fff27a]/50 transition-colors [color-scheme:dark]" />
            @if (form.get('date')?.touched && form.get('date')?.hasError('required')) {
              <p class="text-[#fb5d5d] text-xs">Data obrigatória</p>
            }
          </div>

          <!-- Categoria -->
          <div class="flex flex-col gap-1.5">
            <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Categoria</label>
            <select formControlName="categoryId"
                    class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#fff27a]/50 transition-colors appearance-none cursor-pointer">
              <option value="">Sem categoria</option>
              @for (cat of filteredCategories(); track cat.id) {
                <option [value]="cat.id">{{ cat.name }}</option>
              }
            </select>
          </div>

          <!-- Pagar com (somente para EXPENSE) -->
          @if (form.get('type')?.value === 'EXPENSE') {
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Pagar com</label>
              <div class="flex flex-wrap gap-2">
                <button type="button"
                        (click)="selectPayWith('conta')"
                        [class]="payWith() === 'conta'
                          ? 'px-3 py-1.5 rounded-xl bg-[#fff27a] text-[#1e1e21] text-xs font-bold'
                          : 'px-3 py-1.5 rounded-xl bg-[#1e1e21] border border-white/10 text-white/60 text-xs hover:border-white/30 transition-colors'">
                  Conta
                </button>
                @for (card of cards(); track card.id) {
                  <button type="button"
                          (click)="selectPayWith(card.id)"
                          [class]="payWith() === card.id
                            ? 'px-3 py-1.5 rounded-xl bg-[#8b85c1] text-white text-xs font-bold'
                            : 'px-3 py-1.5 rounded-xl bg-[#1e1e21] border border-white/10 text-white/60 text-xs hover:border-white/30 transition-colors'">
                    {{ card.name }}
                  </button>
                }
              </div>
            </div>

            <!-- Parcelas (quando cartão selecionado) -->
            @if (selectedCard()) {
              <div class="flex flex-col gap-1.5">
                <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Parcelas</label>
                <select formControlName="installments"
                        class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#fff27a]/50 transition-colors appearance-none cursor-pointer">
                  @for (n of installmentOptions; track n) {
                    <option [value]="n">{{ n }}x de {{ installmentValue(n) }}</option>
                  }
                </select>
              </div>
            }
          }

          @if (errorMessage()) {
            <div class="bg-[#fb5d5d]/10 border border-[#fb5d5d]/30 rounded-xl px-4 py-3 text-[#fb5d5d] text-sm">
              {{ errorMessage() }}
            </div>
          }
        </form>
      </div>

      <!-- Actions -->
      <div class="flex justify-end gap-3 px-6 pb-6 pt-2">
        <button mat-dialog-close
                class="h-10 px-5 rounded-full border border-white/20 text-white/60 text-sm font-semibold hover:bg-white/5 transition-colors">
          Cancelar
        </button>
        <button [disabled]="form.invalid || saving()"
                (click)="save()"
                class="h-10 px-5 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-bold hover:opacity-90 active:opacity-80 transition-opacity disabled:opacity-40">
          {{ saving() ? 'Salvando...' : (isEdit ? 'Salvar' : 'Criar') }}
        </button>
      </div>
    </div>
  `,
})
export class TransactionFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private cardService = inject(CardService);
  private dialogRef = inject(MatDialogRef<TransactionFormComponent>);
  private data: DialogData = inject(MAT_DIALOG_DATA);

  saving = signal(false);
  errorMessage = signal('');
  cards = signal<CreditCard[]>([]);
  payWith = signal<string>('conta');

  isEdit = !!this.data.transaction;
  categories = this.data.categories;

  installmentOptions = Array.from({ length: 24 }, (_, i) => i + 1);

  selectedCard = computed(() => {
    const pw = this.payWith();
    return pw === 'conta' ? null : this.cards().find(c => c.id === pw) ?? null;
  });

  form = this.fb.group({
    type: ['EXPENSE', Validators.required],
    description: ['', [Validators.required, Validators.maxLength(255)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    date: [this.todayString(), Validators.required],
    categoryId: ['' as string],
    installments: [1],
  });

  filteredCategories = signal<Category[]>([]);

  private todayString(): string {
    return new Date().toISOString().split('T')[0];
  }

  ngOnInit() {
    if (this.data.transaction) {
      const t = this.data.transaction;
      this.form.patchValue({
        type: t.type,
        description: t.description,
        amount: t.amount,
        date: t.date,
        categoryId: t.categoryId ?? '',
      });
    }
    this.updateFilteredCategories(true);
    this.form.get('type')?.valueChanges.subscribe(() => this.updateFilteredCategories(false));
    this.cardService.getCards().subscribe(cards => this.cards.set(cards));
  }

  selectPayWith(value: string) {
    this.payWith.set(value);
    this.form.get('installments')?.setValue(1);
  }

  installmentValue(n: number): string {
    const amount = this.form.get('amount')?.value ?? 0;
    if (!amount || n === 0) return 'R$ 0,00';
    const perInstallment = amount / n;
    return perInstallment.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  updateFilteredCategories(isInit = false) {
    const type = this.form.get('type')?.value;
    this.filteredCategories.set(this.categories.filter(c => c.type === type));
    if (!isInit) {
      this.form.get('categoryId')?.setValue('');
    }
  }

  save() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set('');

    const { type, description, amount, date, categoryId, installments } = this.form.value;
    const card = this.selectedCard();

    // Compra no cartão (EXPENSE com cartão selecionado)
    if (!this.isEdit && type === 'EXPENSE' && card) {
      this.cardService.createPurchase(card.id, {
        cardId: card.id,
        categoryId: categoryId || null,
        totalAmount: amount!,
        description: description!,
        purchaseDate: date!,
        installmentsCount: installments ?? 1,
      }).subscribe({
        next: () => { this.saving.set(false); this.dialogRef.close(true); },
        error: (err) => {
          this.errorMessage.set(err.error?.message ?? 'Erro ao salvar');
          this.saving.set(false);
        },
      });
      return;
    }

    const obs = this.isEdit
      ? this.transactionService.update(this.data.transaction!.id, {
          categoryId: categoryId || null,
          amount: amount!,
          description: description!,
          date: date!,
        })
      : this.transactionService.create({
          categoryId: categoryId || null,
          type: type as 'INCOME' | 'EXPENSE',
          amount: amount!,
          description: description!,
          date: date!,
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
