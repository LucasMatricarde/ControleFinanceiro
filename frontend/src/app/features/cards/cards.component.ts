import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CardService } from '../../core/services/card.service';
import { CreditCard, FaturaResponse, FaturaHistoryItem, CreateCardRequest } from '../../core/models/card.model';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

@Component({
  selector: 'app-cards',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, FormsModule, ReactiveFormsModule],
  template: `
    <div class="flex flex-col gap-4 h-full">

      <!-- Header -->
      <div class="flex items-center justify-between shrink-0">
        <div>
          <h1 class="text-2xl font-bold text-white">Cartões</h1>
          <p class="text-sm text-white/50 mt-0.5">Gerencie seus cartões e faturas</p>
        </div>
        <button (click)="openNewCardDialog()"
                class="flex items-center gap-2 h-10 px-4 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-bold hover:opacity-90 transition-opacity">
          <span class="material-icons text-[16px]">add</span>
          Novo Cartão
        </button>
      </div>

      <!-- Card selector chips -->
      <div class="flex gap-3 shrink-0" *ngIf="cards().length > 0">
        <button *ngFor="let card of cards()"
                (click)="selectCard(card)"
                [class]="selectedCard()?.id === card.id
                  ? 'px-4 py-2 rounded-2xl bg-[#fff27a] text-[#1e1e21] text-sm font-bold'
                  : 'px-4 py-2 rounded-2xl bg-[#2e3137] text-white text-sm font-medium hover:bg-[#3a3f47] transition-colors'">
          {{ card.name }}
        </button>
      </div>

      <!-- Empty state -->
      <div *ngIf="cards().length === 0"
           class="flex flex-col items-center justify-center flex-1 text-white/40 gap-3">
        <span class="material-icons text-5xl">credit_card_off</span>
        <p class="text-base">Nenhum cartão cadastrado</p>
        <button (click)="openNewCardDialog()"
                class="text-[#fff27a] text-sm hover:opacity-80">
          + Adicionar cartão
        </button>
      </div>

      <!-- Timeline mensal -->
      <div *ngIf="selectedCard() && history().length > 0"
           class="flex gap-2 overflow-x-auto pb-1 shrink-0">
        <button *ngFor="let item of history()"
                (click)="selectMonth(item)"
                [class]="isSelectedMonth(item)
                  ? 'flex flex-col items-center min-w-[72px] px-3 py-2 rounded-2xl bg-[#fff27a] text-[#1e1e21]'
                  : 'flex flex-col items-center min-w-[72px] px-3 py-2 rounded-2xl bg-[#2e3137] text-white/60 hover:bg-[#3a3f47] transition-colors'">
          <span class="text-xs font-bold">{{ monthName(item.month) }}</span>
          <span class="text-xs mt-0.5">{{ item.totalAmount | currency:'BRL':'symbol':'1.0-0' }}</span>
        </button>
      </div>

      <!-- Split view: fatura + lançamentos -->
      <div *ngIf="selectedCard() && fatura()" class="flex gap-4 flex-1 min-h-0">

        <!-- Coluna esquerda: resumo da fatura -->
        <div class="w-56 shrink-0 bg-[#2e3137] rounded-3xl p-5 flex flex-col gap-3">
          <div class="text-xs text-white/40 font-semibold uppercase tracking-wider">
            Fatura {{ monthName(selectedMonthValue()) }}/{{ selectedYearValue() }}
          </div>

          <div class="text-3xl font-bold text-[#fb5d5d]">
            {{ fatura()!.totalAmount | currency:'BRL':'symbol':'1.2-2' }}
          </div>

          <div class="text-xs text-white/50">
            Vence {{ formatDueDate(fatura()!.dueDate) }}
          </div>

          <!-- Limite usado -->
          <div class="flex flex-col gap-1 mt-2">
            <div class="flex justify-between text-xs text-white/50">
              <span>Limite</span>
              <span>{{ selectedCard()!.creditLimit | currency:'BRL':'symbol':'1.0-0' }}</span>
            </div>
            <div class="h-1.5 bg-[#1e1e21] rounded-full overflow-hidden">
              <div class="h-full bg-[#fff27a] rounded-full"
                   [style.width.%]="limitPercent()"></div>
            </div>
            <div class="text-xs text-white/40 text-right">{{ limitPercent() | number:'1.0-0' }}% usado</div>
          </div>

          <!-- À vista vs parcelas -->
          <div class="mt-1 flex flex-col gap-1">
            <div class="flex justify-between text-xs">
              <span class="text-white/50">À vista</span>
              <span class="text-white">{{ aVistaTotal() | currency:'BRL':'symbol':'1.2-2' }}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-white/50">Parcelas</span>
              <span class="text-white">{{ parcelasTotal() | currency:'BRL':'symbol':'1.2-2' }}</span>
            </div>
          </div>

          <!-- Botão deletar cartão -->
          <button (click)="deleteCard()"
                  class="mt-auto text-xs text-white/30 hover:text-[#fb5d5d] transition-colors text-left">
            Remover cartão
          </button>
        </div>

        <!-- Coluna direita: lançamentos -->
        <div class="flex-1 bg-[#2e3137] rounded-3xl p-5 flex flex-col gap-3 min-h-0 overflow-hidden">
          <div class="text-xs text-white/40 font-semibold uppercase tracking-wider shrink-0">
            Lançamentos
          </div>

          <div *ngIf="fatura()!.installments.length === 0"
               class="flex flex-col items-center justify-center flex-1 text-white/30 gap-2">
            <span class="material-icons text-3xl">receipt_long</span>
            <span class="text-sm">Nenhum lançamento neste mês</span>
          </div>

          <div class="flex flex-col gap-2 overflow-y-auto flex-1">
            <div *ngFor="let inst of fatura()!.installments"
                 class="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
              <div class="flex flex-col">
                <span class="text-sm text-white">{{ inst.description }}</span>
                <span class="text-xs text-white/40" *ngIf="inst.totalInstallments > 1">
                  {{ inst.installmentNumber }}/{{ inst.totalInstallments }}
                </span>
              </div>
              <span class="text-sm font-medium"
                    [class]="inst.paid ? 'text-white/40 line-through' : 'text-[#fb5d5d]'">
                {{ inst.amount | currency:'BRL':'symbol':'1.2-2' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Dialog Novo Cartão -->
      <div *ngIf="showDialog()"
           class="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
           (click)="closeDialog()">
        <div class="bg-[#2e3137] rounded-3xl p-6 w-96 flex flex-col gap-4"
             (click)="$event.stopPropagation()">
          <h2 class="text-lg font-bold text-white">Novo Cartão</h2>

          <form [formGroup]="cardForm" (ngSubmit)="submitNewCard()" class="flex flex-col gap-3">

            <div class="flex flex-col gap-1">
              <label class="text-xs text-white/50">Nome do cartão</label>
              <input formControlName="name" type="text" placeholder="Ex: Nubank"
                     class="h-10 rounded-xl bg-[#1e1e21] text-white text-sm px-3 outline-none border border-white/10 focus:border-[#fff27a]">
            </div>

            <div class="flex gap-3">
              <div class="flex flex-col gap-1 flex-1">
                <label class="text-xs text-white/50">Dia fechamento</label>
                <input formControlName="closingDay" type="number" min="1" max="28"
                       class="h-10 rounded-xl bg-[#1e1e21] text-white text-sm px-3 outline-none border border-white/10 focus:border-[#fff27a]">
              </div>
              <div class="flex flex-col gap-1 flex-1">
                <label class="text-xs text-white/50">Dia vencimento</label>
                <input formControlName="dueDay" type="number" min="1" max="28"
                       class="h-10 rounded-xl bg-[#1e1e21] text-white text-sm px-3 outline-none border border-white/10 focus:border-[#fff27a]">
              </div>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs text-white/50">Limite de crédito</label>
              <input formControlName="creditLimit" type="number" min="1" step="100" placeholder="5000"
                     class="h-10 rounded-xl bg-[#1e1e21] text-white text-sm px-3 outline-none border border-white/10 focus:border-[#fff27a]">
            </div>

            <div class="flex gap-3 mt-2">
              <button type="button" (click)="closeDialog()"
                      class="flex-1 h-10 rounded-xl border border-white/20 text-white/60 text-sm hover:border-white/40 transition-colors">
                Cancelar
              </button>
              <button type="submit" [disabled]="cardForm.invalid"
                      class="flex-1 h-10 rounded-xl bg-[#fff27a] text-[#1e1e21] text-sm font-bold disabled:opacity-40 hover:opacity-90 transition-opacity">
                Criar Cartão
              </button>
            </div>
          </form>
        </div>
      </div>

    </div>
  `
})
export class CardsComponent implements OnInit {
  private cardService = inject(CardService);
  private fb = inject(FormBuilder);

  cards = signal<CreditCard[]>([]);
  selectedCard = signal<CreditCard | null>(null);
  history = signal<FaturaHistoryItem[]>([]);
  fatura = signal<FaturaResponse | null>(null);
  showDialog = signal(false);

  selectedYear = signal(new Date().getFullYear());
  selectedMonth = signal(new Date().getMonth() + 1);

  selectedYearValue = computed(() => this.selectedYear());
  selectedMonthValue = computed(() => this.selectedMonth());

  limitPercent = computed(() => {
    const f = this.fatura();
    const c = this.selectedCard();
    if (!f || !c || c.creditLimit === 0) return 0;
    return Math.min((f.totalAmount / c.creditLimit) * 100, 100);
  });

  aVistaTotal = computed(() => {
    const f = this.fatura();
    if (!f) return 0;
    return f.installments
      .filter(i => i.totalInstallments === 1)
      .reduce((sum, i) => sum + i.amount, 0);
  });

  parcelasTotal = computed(() => {
    const f = this.fatura();
    if (!f) return 0;
    return f.installments
      .filter(i => i.totalInstallments > 1)
      .reduce((sum, i) => sum + i.amount, 0);
  });

  cardForm = this.fb.group({
    name: ['', Validators.required],
    closingDay: [15, [Validators.required, Validators.min(1), Validators.max(28)]],
    dueDay: [2, [Validators.required, Validators.min(1), Validators.max(28)]],
    creditLimit: [5000, [Validators.required, Validators.min(1)]]
  });

  ngOnInit() {
    this.loadCards();
  }

  loadCards() {
    this.cardService.getCards().subscribe(cards => {
      this.cards.set(cards);
      if (cards.length > 0 && !this.selectedCard()) {
        this.selectCard(cards[0]);
      }
    });
  }

  selectCard(card: CreditCard) {
    this.selectedCard.set(card);
    this.fatura.set(null);
    this.cardService.getFaturaHistory(card.id).subscribe(h => {
      this.history.set(h);
      // Seleciona mês atual por padrão
      const now = new Date();
      const current = h.find(i => i.year === now.getFullYear() && i.month === now.getMonth() + 1);
      if (current) this.loadFatura(card.id, current.year, current.month);
      else if (h.length > 0) this.loadFatura(card.id, h[h.length - 1].year, h[h.length - 1].month);
    });
  }

  selectMonth(item: FaturaHistoryItem) {
    this.selectedYear.set(item.year);
    this.selectedMonth.set(item.month);
    const card = this.selectedCard();
    if (card) this.loadFatura(card.id, item.year, item.month);
  }

  loadFatura(cardId: string, year: number, month: number) {
    this.selectedYear.set(year);
    this.selectedMonth.set(month);
    this.cardService.getFatura(cardId, year, month).subscribe(f => this.fatura.set(f));
  }

  isSelectedMonth(item: FaturaHistoryItem): boolean {
    return item.year === this.selectedYear() && item.month === this.selectedMonth();
  }

  monthName(month: number): string {
    return MONTH_NAMES[month - 1] ?? '';
  }

  formatDueDate(dateStr: string): string {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  openNewCardDialog() {
    this.cardForm.reset({ closingDay: 15, dueDay: 2, creditLimit: 5000, name: '' });
    this.showDialog.set(true);
  }

  closeDialog() {
    this.showDialog.set(false);
  }

  submitNewCard() {
    if (this.cardForm.invalid) return;
    const v = this.cardForm.value;
    const req: CreateCardRequest = {
      name: v.name!,
      closingDay: v.closingDay!,
      dueDay: v.dueDay!,
      creditLimit: v.creditLimit!
    };
    this.cardService.createCard(req).subscribe(card => {
      this.cards.update(cards => [...cards, card]);
      this.closeDialog();
      this.selectCard(card);
    });
  }

  deleteCard() {
    const card = this.selectedCard();
    if (!card) return;
    if (!confirm(`Remover o cartão "${card.name}"? Todas as compras e parcelas serão excluídas.`)) return;
    this.cardService.deleteCard(card.id).subscribe(() => {
      this.cards.update(cards => cards.filter(c => c.id !== card.id));
      this.selectedCard.set(null);
      this.fatura.set(null);
      this.history.set([]);
    });
  }
}
