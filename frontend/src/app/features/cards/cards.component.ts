import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CardService } from '../../core/services/card.service';
import { TransactionService } from '../../core/services/transaction.service';
import { CreditCard, FaturaResponse, FaturaHistoryItem, CreateCardRequest } from '../../core/models/card.model';
import { Transaction } from '../../core/models/transaction.model';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface VisualCard {
  id: string;
  name: string;
  number: string;
  holder: string;
  exp: string;
  placeholder: boolean;
  toneClass: string;
}

interface TransactionRow {
  id: string;
  name: string;
  transactionId: string;
  card: string;
  date: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  icon: string;
}

interface InvoiceItem {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  paid: boolean;
  accent: string;
  icon: string;
}

interface WeeklyExpensePoint {
  label: string;
  amount: number;
  height: number;
  active: boolean;
}

@Component({
  selector: 'app-cards',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, ReactiveFormsModule],
  styles: [`:host { display: block; height: 100%; }`],
  template: `
    <div class="h-full min-h-0 overflow-hidden">
      <div class="grid grid-cols-[minmax(0,1fr)_410px] grid-rows-[360px_minmax(0,1fr)] gap-6 h-full min-h-0">
        <section class="min-h-0 overflow-hidden">
          <div class="flex items-center justify-between h-11">
            <h1 class="text-[26px] leading-none font-semibold text-white">My cards</h1>
            <button (click)="openNewCardDialog()"
                    class="h-10 px-4 rounded-full border border-white/20 text-white text-sm font-semibold flex items-center gap-2 hover:bg-white/8 transition-colors">
              <span class="material-icons text-[18px] leading-none">add</span>
              Add Card
            </button>
          </div>

          <div class="mt-6 flex gap-6 overflow-hidden">
            @for (card of visualCards(); track card.id) {
              <button type="button"
                      (click)="card.placeholder ? openNewCardDialog() : selectCardById(card.id)"
                      class="relative w-[258px] h-[171px] rounded-[22px] overflow-hidden text-left shrink-0 shadow-[0_18px_34px_rgba(0,0,0,0.22)] transition-transform hover:-translate-y-0.5"
                      [class]="card.toneClass + (selectedCard()?.id === card.id ? ' ring-2 ring-[#fff27a]' : '')">
                <div class="absolute inset-0 pointer-events-none bg-[linear-gradient(140deg,rgba(255,255,255,0.28),rgba(255,255,255,0)_42%,rgba(0,0,0,0.22))]"></div>
                <div class="relative h-full p-5 flex flex-col text-white">
                  <div class="flex items-start justify-between">
                    <span class="material-icons rotate-90 text-[23px] text-white/80">wifi</span>
                    <div class="flex">
                      <span class="w-7 h-7 rounded-full bg-[#ec001b]/90"></span>
                      <span class="w-7 h-7 rounded-full bg-[#f79e1b]/90 -ml-3.5"></span>
                    </div>
                  </div>

                  <div class="mt-auto">
                    <p class="text-[18px] font-bold tracking-[1.6px] leading-none truncate">{{ card.number }}</p>
                    <div class="mt-5 flex justify-between gap-4">
                      <div class="min-w-0">
                        <p class="text-[9px] uppercase text-white/55 font-bold tracking-[1px]">Card holder</p>
                        <p class="mt-1 text-[13px] font-bold truncate">{{ card.holder }}</p>
                      </div>
                      <div class="text-right shrink-0">
                        <p class="text-[9px] uppercase text-white/55 font-bold tracking-[1px]">Exp</p>
                        <p class="mt-1 text-[13px] font-bold">{{ card.exp }}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            }
          </div>
        </section>

        <section class="bg-[#2e3137] rounded-[28px] px-5 py-5 min-h-0 overflow-hidden flex flex-col">
          <div class="flex items-center justify-between shrink-0">
            <h2 class="text-[22px] leading-none font-semibold text-white">My expenses</h2>
            <button class="h-9 px-4 rounded-full bg-[#1e1e21] text-white text-[13px] font-semibold flex items-center gap-1.5">
              Week
              <span class="material-icons text-[17px] text-white/55">keyboard_arrow_down</span>
            </button>
          </div>

          <div class="relative flex-1 mt-8 min-h-0">
            <div class="absolute left-[129px] top-0 text-center">
              <p class="text-[13px] font-bold text-[#fff27a]">$8 000</p>
              <div class="mx-auto mt-1 h-5 w-px bg-[#fff27a]/70"></div>
            </div>
            <div class="h-full flex items-end justify-between gap-3 pt-12">
              @for (point of weeklyExpenses(); track point.label) {
                <div class="flex flex-col items-center justify-end gap-3 h-full min-w-0">
                  <div class="w-6 rounded-full overflow-hidden bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.12)_0_3px,rgba(255,255,255,0.04)_3px_7px)] flex items-end"
                       [style.height.%]="point.height">
                    <div class="w-full rounded-full" [class]="point.active ? 'bg-[#fff27a]' : 'bg-transparent'" [style.height.%]="point.active ? 100 : 0"></div>
                  </div>
                  <span class="text-[12px] font-semibold" [class]="point.active ? 'text-white' : 'text-[#b1b1b1]'">{{ point.label }}</span>
                </div>
              }
            </div>
          </div>
        </section>

        <section class="bg-[#2e3137] rounded-[28px] px-5 py-5 min-h-0 overflow-hidden flex flex-col">
          <div class="flex items-center justify-between shrink-0">
            <h2 class="text-[22px] leading-none font-semibold text-white">Transactions</h2>
            <button class="h-9 px-4 rounded-full bg-[#1e1e21] text-white text-[13px] font-semibold flex items-center gap-1.5">
              Month
              <span class="material-icons text-[17px] text-white/55">keyboard_arrow_down</span>
            </button>
          </div>

          <div class="mt-5 flex items-center justify-between shrink-0">
            <div class="flex rounded-full bg-[#1e1e21] p-1">
              <button class="h-8 px-4 rounded-full bg-white text-[#1e1e21] text-[13px] font-bold">All</button>
              <button class="h-8 px-4 rounded-full text-white/55 text-[13px] font-semibold">Income</button>
              <button class="h-8 px-4 rounded-full text-white/55 text-[13px] font-semibold">Outcome</button>
            </div>
          </div>

          <div class="mt-5 grid grid-cols-[minmax(0,1.2fr)_104px_74px_66px_86px] gap-3 px-1 text-[11px] text-[#b1b1b1] font-bold shrink-0">
            <span>Name</span>
            <span>Transaction ID</span>
            <span>Card</span>
            <span>Date</span>
            <span class="text-right">Amount</span>
          </div>

          <div class="mt-2 min-h-0 overflow-hidden">
            @for (row of transactionRows(); track row.id; let last = $last) {
              <div class="grid grid-cols-[minmax(0,1.2fr)_104px_74px_66px_86px] gap-3 items-center py-3 px-1"
                   [class]="!last ? 'border-b border-white/8' : ''">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-9 h-9 rounded-full bg-[#1e1e21] flex items-center justify-center shrink-0">
                    <span class="material-icons text-[17px]" [class]="row.type === 'INCOME' ? 'text-[#00b934]' : 'text-white/70'">{{ row.icon }}</span>
                  </div>
                  <span class="text-[13px] font-semibold text-white truncate">{{ row.name }}</span>
                </div>
                <span class="text-[12px] text-[#b1b1b1] truncate">{{ row.transactionId }}</span>
                <span class="text-[12px] text-white/75 truncate">{{ row.card }}</span>
                <span class="text-[12px] text-[#b1b1b1]">{{ row.date }}</span>
                <span class="text-right text-[13px] font-bold truncate" [class]="row.type === 'INCOME' ? 'text-[#00b934]' : 'text-white'">
                  {{ row.type === 'INCOME' ? '+' : '-' }}{{ row.amount | currency:'BRL':'symbol':'1.0-0' }}
                </span>
              </div>
            }
          </div>
        </section>

        <section class="bg-[#2e3137] rounded-[28px] px-5 py-5 min-h-0 overflow-hidden flex flex-col">
          <div class="flex items-center justify-between shrink-0">
            <h2 class="text-[22px] leading-none font-semibold text-white">Invoices</h2>
            <button class="w-9 h-9 rounded-full bg-[#fff27a] flex items-center justify-center">
              <span class="material-icons text-[#1e1e21] text-[18px]">arrow_forward</span>
            </button>
          </div>

          <div class="mt-5 min-h-0 overflow-hidden">
            @for (invoice of invoiceItems(); track invoice.id; let last = $last) {
              <div class="flex items-center gap-3 py-3" [class]="!last ? 'border-b border-white/8' : ''">
                <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0" [style.background]="invoice.accent">
                  <span class="material-icons text-white text-[17px]">{{ invoice.icon }}</span>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-[13px] font-semibold text-white truncate">{{ invoice.title }}</p>
                  <p class="text-[11px] text-[#b1b1b1] mt-0.5 truncate">{{ invoice.subtitle }}</p>
                </div>
                <div class="text-right shrink-0">
                  <p class="text-[13px] font-bold text-white">{{ invoice.amount | currency:'BRL':'symbol':'1.0-0' }}</p>
                  <p class="text-[10px] font-semibold mt-0.5" [class]="invoice.paid ? 'text-[#00b934]' : 'text-[#fff27a]'">
                    {{ invoice.paid ? 'Paid' : 'Open' }}
                  </p>
                </div>
              </div>
            }
          </div>
        </section>
      </div>

      <div *ngIf="showDialog()"
           class="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
           (click)="closeDialog()">
        <div class="bg-[#2e3137] rounded-3xl p-6 w-96 flex flex-col gap-4 shadow-2xl"
             (click)="$event.stopPropagation()">
          <h2 class="text-lg font-bold text-white">Novo Cartao</h2>

          <form [formGroup]="cardForm" (ngSubmit)="submitNewCard()" class="flex flex-col gap-3">
            <div class="flex flex-col gap-1">
              <label class="text-xs text-white/50">Nome do cartao</label>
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
              <label class="text-xs text-white/50">Limite de credito</label>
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
                Criar Cartao
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CardsComponent implements OnInit {
  private cardService = inject(CardService);
  private transactionService = inject(TransactionService);
  private fb = inject(FormBuilder);

  cards = signal<CreditCard[]>([]);
  selectedCard = signal<CreditCard | null>(null);
  history = signal<FaturaHistoryItem[]>([]);
  fatura = signal<FaturaResponse | null>(null);
  transactions = signal<Transaction[]>([]);
  showDialog = signal(false);

  selectedYear = signal(new Date().getFullYear());
  selectedMonth = signal(new Date().getMonth() + 1);

  readonly placeholderTransactions: TransactionRow[] = [
    { id: 'placeholder-transaction-1', name: 'Online Shopping', transactionId: '#TR-7290', card: 'Visa', date: '04/18', amount: 1200, type: 'EXPENSE', icon: 'shopping_bag' },
    { id: 'placeholder-transaction-2', name: 'Salary', transactionId: '#TR-7286', card: 'Bank', date: '04/17', amount: 6200, type: 'INCOME', icon: 'payments' },
    { id: 'placeholder-transaction-3', name: 'Restaurant', transactionId: '#TR-7241', card: 'Card', date: '04/15', amount: 380, type: 'EXPENSE', icon: 'restaurant' },
    { id: 'placeholder-transaction-4', name: 'Transport', transactionId: '#TR-7219', card: 'Card', date: '04/13', amount: 96, type: 'EXPENSE', icon: 'directions_car' },
    { id: 'placeholder-transaction-5', name: 'Subscription', transactionId: '#TR-7202', card: 'Visa', date: '04/11', amount: 64, type: 'EXPENSE', icon: 'subscriptions' },
  ];

  readonly placeholderInvoices: InvoiceItem[] = [
    { id: 'placeholder-invoice-1', title: 'Figma', subtitle: 'Design subscription', amount: 48, paid: false, accent: '#8b85c1', icon: 'design_services' },
    { id: 'placeholder-invoice-2', title: 'Netflix', subtitle: 'Streaming services', amount: 64, paid: true, accent: '#fb5d5d', icon: 'movie' },
    { id: 'placeholder-invoice-3', title: 'Spotify', subtitle: 'Music plan', amount: 22, paid: false, accent: '#00b934', icon: 'music_note' },
    { id: 'placeholder-invoice-4', title: 'Cloud Storage', subtitle: 'Workspace files', amount: 42, paid: true, accent: '#a4adff', icon: 'cloud' },
    { id: 'placeholder-invoice-5', title: 'Mobile', subtitle: 'Phone invoice', amount: 89, paid: false, accent: '#d1b1c8', icon: 'smartphone' },
    { id: 'placeholder-invoice-6', title: 'Internet', subtitle: 'Home network', amount: 132, paid: false, accent: '#494c51', icon: 'router' },
  ];

  readonly currentMonthLabel = computed(() => {
    const month = MONTH_NAMES[this.selectedMonth() - 1] ?? '';
    return `${month} ${this.selectedYear()}`;
  });

  readonly visualCards = computed<VisualCard[]>(() => {
    const selected = this.selectedCard();
    const realCards = this.cards().slice(0, 3).map((card, index) => this.toVisualCard(card, index, selected?.id === card.id));
    const placeholders = [this.placeholderCard(0), this.placeholderCard(1), this.placeholderCard(2)].slice(realCards.length);
    return [...realCards, ...placeholders].slice(0, 3);
  });

  readonly transactionRows = computed<TransactionRow[]>(() => {
    const realRows = this.transactions()
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
      .map(t => this.toTransactionRow(t));

    return [...realRows, ...this.placeholderTransactions].slice(0, 5);
  });

  readonly weeklyExpenses = computed<WeeklyExpensePoint[]>(() => {
    const totals = Array.from({ length: 7 }, (_, index) => index === 3 ? 8000 : [2200, 3600, 5100, 8000, 4300, 5900, 2600][index]);

    for (const transaction of this.transactions()) {
      if (transaction.type !== 'EXPENSE') continue;
      const day = new Date(`${transaction.date}T00:00:00`).getDay();
      const mondayIndex = day === 0 ? 6 : day - 1;
      totals[mondayIndex] += transaction.amount;
    }

    const max = Math.max(...totals, 1);
    return WEEK_LABELS.map((label, index) => ({
      label,
      amount: totals[index],
      height: Math.max((totals[index] / max) * 72, 18),
      active: index === 3,
    }));
  });

  readonly invoiceItems = computed<InvoiceItem[]>(() => {
    const selected = this.selectedCard();
    const fatura = this.fatura();
    const items: InvoiceItem[] = [];

    if (selected && fatura) {
      items.push({
        id: `${selected.id}-${fatura.year}-${fatura.month}`,
        title: this.truncate(`${selected.name} invoice`, 18),
        subtitle: `Due ${this.formatDueDate(fatura.dueDate)}`,
        amount: fatura.totalAmount,
        paid: false,
        accent: '#8b85c1',
        icon: 'credit_card',
      });
    }

    for (const item of this.history().slice(-6).reverse()) {
      const id = `${selected?.id ?? 'card'}-${item.year}-${item.month}`;
      if (items.some(invoice => invoice.id === id)) continue;
      items.push({
        id,
        title: `${this.monthName(item.month)} statement`,
        subtitle: item.paid ? 'Closed statement' : 'Open statement',
        amount: item.totalAmount,
        paid: item.paid,
        accent: item.paid ? '#00b934' : '#fb5d5d',
        icon: 'receipt_long',
      });
    }

    return [...items, ...this.placeholderInvoices].slice(0, 6);
  });

  cardForm = this.fb.group({
    name: ['', Validators.required],
    closingDay: [15, [Validators.required, Validators.min(1), Validators.max(28)]],
    dueDay: [2, [Validators.required, Validators.min(1), Validators.max(28)]],
    creditLimit: [5000, [Validators.required, Validators.min(1)]],
  });

  ngOnInit() {
    this.loadCards();
    this.loadTransactions();
  }

  loadCards() {
    this.cardService.getCards().subscribe(cards => {
      this.cards.set(cards);
      if (cards.length > 0 && !this.selectedCard()) {
        this.selectCard(cards[0]);
      }
    });
  }

  loadTransactions() {
    const now = new Date();
    this.transactionService.getByMonthYear(now.getMonth() + 1, now.getFullYear()).subscribe(transactions => {
      this.transactions.set(transactions);
    });
  }

  selectCardById(id: string) {
    const card = this.cards().find(c => c.id === id);
    if (card) this.selectCard(card);
  }

  selectCard(card: CreditCard) {
    this.selectedCard.set(card);
    this.fatura.set(null);

    this.cardService.getFaturaHistory(card.id).subscribe(h => {
      this.history.set(h);
      const now = new Date();
      const current = h.find(i => i.year === now.getFullYear() && i.month === now.getMonth() + 1);
      if (current) this.loadFatura(card.id, current.year, current.month);
      else if (h.length > 0) this.loadFatura(card.id, h[h.length - 1].year, h[h.length - 1].month);
      else this.loadFatura(card.id, now.getFullYear(), now.getMonth() + 1);
    });
  }

  loadFatura(cardId: string, year: number, month: number) {
    this.selectedYear.set(year);
    this.selectedMonth.set(month);
    this.cardService.getFatura(cardId, year, month).subscribe(f => this.fatura.set(f));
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
      creditLimit: v.creditLimit!,
    };
    this.cardService.createCard(req).subscribe(card => {
      this.cards.update(cards => [...cards, card]);
      this.closeDialog();
      this.selectCard(card);
    });
  }

  monthName(month: number): string {
    return MONTH_NAMES[month - 1] ?? '';
  }

  formatDueDate(dateStr: string): string {
    const d = new Date(`${dateStr}T00:00:00`);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  private toVisualCard(card: CreditCard, index: number, _isSelected: boolean): VisualCard {
    const suffix = String(Math.abs(this.hash(card.id))).padStart(4, '0').slice(0, 4);
    return {
      id: card.id,
      name: this.truncate(card.name, 18),
      number: `1253 5432 3521 ${suffix}`,
      holder: this.truncate(card.name, 16),
      exp: `${String(card.dueDay).padStart(2, '0')}/29`,
      placeholder: false,
      toneClass: ['bg-[#8b85c1]', 'bg-[#a4adff]', 'bg-[#d1b1c8]'][index % 3],
    };
  }

  private placeholderCard(index: number): VisualCard {
    return {
      id: `placeholder-card-${index}`,
      name: 'Add card',
      number: ['1253 5432 3521 2516', '4251 8582 1245 4556', '8596 2154 7845 6632'][index],
      holder: ['Michael Smith', 'Jenny Wilson', 'Robert Fox'][index],
      exp: ['09/25', '11/26', '06/27'][index],
      placeholder: true,
      toneClass: ['bg-[#8b85c1]', 'bg-[#a4adff]', 'bg-[#d1b1c8]'][index],
    };
  }

  private toTransactionRow(transaction: Transaction): TransactionRow {
    const selected = this.selectedCard();
    return {
      id: transaction.id,
      name: this.truncate(transaction.description, 20),
      transactionId: `#${transaction.id.slice(0, 8)}`,
      card: selected ? this.truncate(selected.name, 8) : 'Account',
      date: this.formatCompactDate(transaction.date),
      amount: transaction.amount,
      type: transaction.type,
      icon: transaction.type === 'INCOME' ? 'south_west' : 'north_east',
    };
  }

  private formatCompactDate(dateStr: string): string {
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr.slice(0, 5);
    return `${month}/${day}`;
  }

  private truncate(value: string, max: number): string {
    return value.length > max ? `${value.slice(0, Math.max(0, max - 1))}...` : value;
  }

  private hash(value: string): number {
    return value.split('').reduce((total, char) => ((total << 5) - total + char.charCodeAt(0)) | 0, 0);
  }
}
