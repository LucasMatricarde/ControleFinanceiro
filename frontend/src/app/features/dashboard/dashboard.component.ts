import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CardService } from '../../core/services/card.service';
import { TransactionService } from '../../core/services/transaction.service';
import { CreditCard, FaturaHistoryItem, FaturaResponse } from '../../core/models/card.model';
import { Transaction } from '../../core/models/transaction.model';

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CARD_TONES = ['bg-[#8b85c1]', 'bg-[#a4adff]', 'bg-[#d1b1c8]'];

interface VisualCard {
  id: string;
  number: string;
  bank: string;
  exp: string;
  network: string;
  placeholder: boolean;
  toneClass: string;
}

interface WeeklyExpensePoint {
  label: string;
  amount: number;
  height: number;
  active: boolean;
}

interface TransactionRow {
  id: string;
  name: string;
  transactionId: string;
  card: string;
  date: string;
  amount: string;
  positive: boolean;
  icon: string;
}

interface InvoiceItem {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  accent: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styles: [`:host { display: block; height: 100%; }`],
  template: `
    <div class="h-full min-h-0 overflow-hidden">
      <div class="grid grid-cols-[minmax(0,798px)_minmax(410px,482px)] grid-rows-[244px_minmax(0,1fr)] gap-6 h-full min-h-0 min-w-[1304px]">
        <section class="min-h-0 overflow-hidden">
          <div class="flex h-12 items-center justify-between">
            <h1 class="text-[26px] font-semibold leading-none text-white">My cards</h1>
            <a routerLink="/cards"
               class="flex h-12 items-center gap-2 rounded-full border border-white/11 px-4 text-[14px] font-medium text-white transition-colors hover:bg-white/5">
              <span class="material-icons text-[20px] leading-none">add</span>
              Add Card
            </a>
          </div>

          <div class="mt-6 flex items-center gap-3 overflow-hidden">
            @for (card of visualCards(); track card.id) {
              <button type="button"
                      [routerLink]="card.placeholder ? '/cards' : null"
                      class="relative w-[258px] h-[171px] shrink-0 overflow-hidden rounded-[15.5px] text-left shadow-[8px_34px_55px_10px_rgba(17,54,129,0.06)] transition-transform hover:-translate-y-0.5"
                      [class]="card.toneClass">
                <div class="absolute bottom-0 left-0 right-0 h-[48px] bg-[rgba(74,74,74,0.25)] backdrop-blur-[2px] pointer-events-none"></div>
                <span class="material-icons absolute left-[14px] top-[18px] rotate-90 text-[18px] text-white/80">wifi</span>
                <div class="absolute left-[14px] right-[14px] top-[62px] text-white">
                  <p class="truncate text-center text-[18px] font-extrabold leading-[21px] tracking-[1.6px]">{{ card.number }}</p>
                  <p class="mt-[5px] truncate text-[10px] font-medium tracking-[0.4px]">{{ card.bank }}</p>
                </div>
                <div class="absolute bottom-[17px] left-[14px] flex items-center gap-[4px] text-[10px] tracking-[0.4px] text-white">
                  <span class="opacity-80">Exp</span>
                  <span class="font-extrabold">{{ card.exp }}</span>
                </div>
                @if (card.network === 'visa') {
                  <span class="absolute bottom-[16px] right-[14px] text-[17px] font-extrabold italic tracking-[-0.5px] text-white">VISA</span>
                } @else {
                  <span class="absolute bottom-[13px] right-[14px] flex">
                    <span class="h-6 w-6 rounded-full bg-white/80"></span>
                    <span class="-ml-3 h-6 w-6 rounded-full bg-white/55"></span>
                  </span>
                }
              </button>
            }
          </div>
        </section>

        <section class="flex min-h-0 flex-col overflow-hidden rounded-[24px] bg-[#2e3137] px-4 py-6">
          <div class="flex items-center justify-between">
            <h2 class="text-[18px] font-semibold leading-none text-white">My expenses</h2>
            <button class="flex h-9 items-center gap-2 rounded-full border border-white/11 px-4 text-[14px] text-white">
              Week
              <span class="material-icons rotate-[-90deg] text-[16px] text-white/65">chevron_left</span>
            </button>
          </div>

          <div class="relative mt-6 flex min-h-0 flex-1">
            <div class="absolute left-[142px] top-[-3px] z-10 rounded-full bg-[#fff27a] px-4 py-1 text-[12px] font-semibold text-[#1e1e21]">$8 000</div>
            <div class="grid w-[47px] shrink-0 grid-rows-4 text-[14px] font-medium text-white/65">
              <span>$8K</span>
              <span>$4K</span>
              <span>$1K</span>
              <span>$0</span>
            </div>
            <div class="relative flex flex-1 flex-col pl-3">
              <div class="absolute inset-x-3 top-[10px] h-px bg-white/5"></div>
              <div class="absolute inset-x-3 top-[43px] h-px bg-white/5"></div>
              <div class="absolute inset-x-3 top-[76px] h-px bg-white/5"></div>
              <div class="absolute inset-x-3 top-[108px] h-px bg-white/5"></div>
              <div class="flex min-h-0 flex-1 items-end justify-between px-2 pb-[19px]">
                @for (point of weeklyExpenses(); track point.label) {
                  <div class="flex h-[110px] w-[32px] items-end justify-center">
                    <div class="w-[32px] rounded-full"
                         [class]="point.active ? 'bg-[#fff27a]' : 'bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.13)_0_4px,rgba(255,255,255,0.04)_4px_8px)]'"
                         [style.height.px]="point.height"></div>
                  </div>
                }
              </div>
              <div class="grid grid-cols-7 text-center text-[14px] font-medium text-white/65">
                @for (point of weeklyExpenses(); track point.label) {
                  <span>{{ point.label }}</span>
                }
              </div>
            </div>
          </div>
        </section>

        <section class="flex min-h-0 flex-col overflow-hidden rounded-[24px] bg-[#2e3137] px-4 py-6">
          <div class="flex items-center justify-between">
            <h2 class="text-[18px] font-semibold leading-none text-white">Transactions</h2>
            <div class="flex items-center gap-3">
              <div class="flex rounded-full bg-[#1e1e21] p-0.5">
                <button class="h-8 rounded-full bg-white px-6 text-[14px] font-medium text-[#1e1e21]">All</button>
                <button class="h-8 rounded-full px-5 text-[14px] font-medium text-white/65">Income</button>
                <button class="h-8 rounded-full px-5 text-[14px] font-medium text-white/65">Outcome</button>
              </div>
              <button class="flex h-9 items-center gap-2 rounded-full border border-white/11 px-4 text-[14px] text-white">
                Month
                <span class="material-icons rotate-[-90deg] text-[16px] text-white/65">chevron_left</span>
              </button>
            </div>
          </div>

          <div class="mt-6 grid grid-cols-[160px_108px_72px_144px_80px] justify-between border-b border-white/11 pb-4 text-[16px] font-medium text-white/60">
            <span>Name</span>
            <span>Transaction ID</span>
            <span>Card</span>
            <span>Date</span>
            <span>Amount</span>
          </div>

          <div class="min-h-0 overflow-hidden">
            @for (row of transactionRows(); track row.id; let last = $last) {
              <div class="grid grid-cols-[160px_108px_72px_144px_80px] items-center justify-between py-4"
                   [class]="!last ? 'border-b border-white/10' : ''">
                <div class="flex min-w-0 items-center gap-2">
                  <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <span class="material-icons text-[20px] text-white/70">{{ row.icon }}</span>
                  </span>
                  <span class="truncate text-[16px] font-semibold text-white">{{ row.name }}</span>
                </div>
                <span class="text-[16px] font-medium text-white">{{ row.transactionId }}</span>
                <span class="text-[16px] font-medium text-white">{{ row.card }}</span>
                <span class="text-[16px] font-medium text-white">{{ row.date }}</span>
                <span class="text-[16px] font-medium" [class]="row.positive ? 'text-[#00b934] font-semibold' : 'text-white'">{{ row.amount }}</span>
              </div>
            }
          </div>
        </section>

        <section class="flex min-h-0 flex-col overflow-hidden rounded-[24px] bg-[#2e3137] px-4 py-6">
          <div class="flex items-center justify-between">
            <h2 class="text-[18px] font-semibold leading-none text-white">Invoices</h2>
            <a routerLink="/cards" class="flex h-8 w-8 items-center justify-center rounded-full border border-white/11">
              <span class="material-icons text-[16px] text-white/70">arrow_forward</span>
            </a>
          </div>

          <div class="mt-6 min-h-0 overflow-hidden">
            @for (invoice of invoiceItems(); track invoice.id; let last = $last) {
              <div class="flex items-center justify-between gap-3 py-4"
                   [class]="!last ? 'border-b border-white/11' : ''">
                <div class="flex min-w-0 items-center gap-2">
                  <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full" [style.background]="invoice.accent">
                    <span class="material-icons text-[20px] text-white">{{ invoice.icon }}</span>
                  </span>
                  <span class="min-w-0">
                    <p class="truncate text-[16px] font-semibold leading-[22px] text-white">{{ invoice.title }}</p>
                    <p class="truncate text-[12px] font-medium leading-[16px] text-[#b1b1b1]">{{ invoice.subtitle }}</p>
                  </span>
                </div>
                <span class="shrink-0 text-[16px] font-semibold text-white">{{ invoice.amount }}</span>
              </div>
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private cardService = inject(CardService);
  private transactionService = inject(TransactionService);

  cards = signal<CreditCard[]>([]);
  selectedCard = signal<CreditCard | null>(null);
  fatura = signal<FaturaResponse | null>(null);
  history = signal<FaturaHistoryItem[]>([]);
  transactions = signal<Transaction[]>([]);

  readonly placeholderTransactions: TransactionRow[] = [
    { id: 'placeholder-transaction-1', name: 'Coffee shop', transactionId: '#12548796', card: '**** 9800', date: '12 May, 5:40pm', amount: '-$25,90', positive: false, icon: 'local_cafe' },
    { id: 'placeholder-transaction-2', name: 'Refund for the order', transactionId: '#56478767', card: '**** 9800', date: '12 May, 8:00pm', amount: '$340,80', positive: true, icon: 'shopping_bag' },
    { id: 'placeholder-transaction-3', name: 'TCS Services', transactionId: '#09873425', card: '**** 3090', date: '11 May, 3:23am', amount: '-$200,00', positive: false, icon: 'download' },
    { id: 'placeholder-transaction-4', name: 'Grocery store', transactionId: '#09740001', card: '**** 0032', date: '10 May, 12:40pm', amount: '-$743,00', positive: false, icon: 'shopping_cart' },
    { id: 'placeholder-transaction-5', name: 'Nike store', transactionId: '#00043651', card: '**** 0032', date: '8 May, 5:40pm', amount: '-$1743,00', positive: false, icon: 'checkroom' },
  ];

  readonly placeholderInvoices: InvoiceItem[] = [
    { id: 'placeholder-invoice-1', title: 'Apple store', subtitle: '12m ago', amount: '$320,00', accent: 'rgba(255,255,255,0.15)', icon: 'apple' },
    { id: 'placeholder-invoice-2', title: 'John Smith', subtitle: '6h ago', amount: '$2800,00', accent: '#d15a86', icon: 'person' },
    { id: 'placeholder-invoice-3', title: 'Playstation', subtitle: '16h ago', amount: '$80,20', accent: 'rgba(255,255,255,0.15)', icon: 'sports_esports' },
    { id: 'placeholder-invoice-4', title: 'Megogo', subtitle: '1 day ago', amount: '$12,99', accent: '#4c7775', icon: 'movie' },
    { id: 'placeholder-invoice-5', title: 'Sarah S.', subtitle: '11 May, 1:55pm', amount: '$890,90', accent: '#f05a28', icon: 'person' },
    { id: 'placeholder-invoice-6', title: 'Netflix', subtitle: '11 May, 1:55pm', amount: '$120,00', accent: 'rgba(255,255,255,0.15)', icon: 'theaters' },
  ];

  readonly visualCards = computed<VisualCard[]>(() => {
    const realCards = this.cards().slice(0, 3).map((card, index) => this.toVisualCard(card, index));
    const placeholders = [this.placeholderCard(0), this.placeholderCard(1), this.placeholderCard(2)].slice(realCards.length);
    return [...realCards, ...placeholders].slice(0, 3);
  });

  readonly weeklyExpenses = computed<WeeklyExpensePoint[]>(() => {
    const totals = [2200, 8000, 6800, 8000, 7000, 6400, 2600];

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
      height: Math.max(Math.round((totals[index] / max) * 98), 37),
      active: index === 3,
    }));
  });

  readonly transactionRows = computed<TransactionRow[]>(() => {
    const realRows = this.transactions()
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
      .map(transaction => this.toTransactionRow(transaction));

    return [...realRows, ...this.placeholderTransactions].slice(0, 5);
  });

  readonly invoiceItems = computed<InvoiceItem[]>(() => {
    const selected = this.selectedCard();
    const fatura = this.fatura();
    const items: InvoiceItem[] = [];

    if (selected && fatura) {
      items.push({
        id: `${selected.id}-${fatura.year}-${fatura.month}`,
        title: `${this.truncate(selected.name, 16)} invoice`,
        subtitle: `Due ${this.formatDueDate(fatura.dueDate)}`,
        amount: this.formatMoney(fatura.totalAmount),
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
        amount: this.formatMoney(item.totalAmount),
        accent: item.paid ? '#00b934' : '#fb5d5d',
        icon: 'receipt_long',
      });
    }

    return [...items, ...this.placeholderInvoices].slice(0, 6);
  });

  ngOnInit() {
    this.loadCards();
    this.loadTransactions();
  }

  private loadCards() {
    this.cardService.getCards().subscribe({
      next: cards => {
        this.cards.set(cards);
        if (cards.length > 0) this.selectCard(cards[0]);
      },
      error: () => this.cards.set([]),
    });
  }

  private selectCard(card: CreditCard) {
    this.selectedCard.set(card);
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    this.cardService.getFatura(card.id, year, month).subscribe({
      next: fatura => this.fatura.set(fatura),
      error: () => this.fatura.set(null),
    });
    this.cardService.getFaturaHistory(card.id).subscribe({
      next: history => this.history.set(history),
      error: () => this.history.set([]),
    });
  }

  private loadTransactions() {
    const now = new Date();
    this.transactionService.getByMonthYear(now.getMonth() + 1, now.getFullYear()).subscribe({
      next: transactions => this.transactions.set(transactions),
      error: () => this.transactions.set([]),
    });
  }

  private toVisualCard(card: CreditCard, index: number): VisualCard {
    const suffix = String(Math.abs(this.hash(card.id))).padStart(4, '0').slice(0, 4);
    return {
      id: card.id,
      number: `1253 5432 3521 ${suffix}`,
      bank: this.truncate(card.name, 18),
      exp: `${String(card.dueDay).padStart(2, '0')}/29`,
      network: index === 2 ? 'visa' : 'mastercard',
      placeholder: false,
      toneClass: CARD_TONES[index % CARD_TONES.length],
    };
  }

  private placeholderCard(index: number): VisualCard {
    return [
      { id: 'placeholder-card-1', number: '1253  5432  3521  3090', bank: 'National WBank', exp: '09/24', network: 'mastercard', placeholder: true, toneClass: CARD_TONES[0] },
      { id: 'placeholder-card-2', number: '5647  4736  4758  9800', bank: 'National WBank', exp: '04/26', network: 'mastercard', placeholder: true, toneClass: CARD_TONES[1] },
      { id: 'placeholder-card-3', number: '4531  0000  8374  0032', bank: 'National WBank', exp: '09/24', network: 'visa', placeholder: true, toneClass: CARD_TONES[2] },
    ][index];
  }

  private toTransactionRow(transaction: Transaction): TransactionRow {
    const positive = transaction.type === 'INCOME';
    return {
      id: transaction.id,
      name: this.truncate(transaction.description, 22),
      transactionId: `#${transaction.id.slice(0, 8)}`,
      card: this.selectedCard() ? `**** ${this.lastFour(this.selectedCard()!.id)}` : '**** 0000',
      date: this.formatTransactionDate(transaction.date),
      amount: `${positive ? '' : '-'}${this.formatMoney(transaction.amount)}`,
      positive,
      icon: positive ? 'shopping_bag' : 'local_cafe',
    };
  }

  private formatMoney(value: number): string {
    const normalized = Math.abs(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).replace('.', ',');
    return `$${normalized}`;
  }

  private formatTransactionDate(dateStr: string): string {
    const date = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) + ', 5:40pm';
  }

  private formatDueDate(dateStr: string): string {
    const date = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  }

  private monthName(month: number): string {
    return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1] ?? 'Month';
  }

  private truncate(value: string, max: number): string {
    return value.length > max ? `${value.slice(0, max - 1)}...` : value;
  }

  private lastFour(value: string): string {
    return String(Math.abs(this.hash(value))).padStart(4, '0').slice(0, 4);
  }

  private hash(value: string): number {
    return value.split('').reduce((total, char) => ((total << 5) - total + char.charCodeAt(0)) | 0, 0);
  }
}
