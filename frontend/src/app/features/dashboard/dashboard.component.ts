import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgApexchartsModule } from 'ng-apexcharts';
import {
  ApexChart, ApexNonAxisChartSeries, ApexPlotOptions, ApexDataLabels,
  ApexXAxis, ApexYAxis, ApexGrid, ApexFill, ApexTooltip,
  ApexAxisChartSeries, ApexLegend, ApexStroke
} from 'ng-apexcharts';
import { TransactionService } from '../../core/services/transaction.service';
import { CategoryService } from '../../core/services/category.service';
import { Transaction, MonthlySummary } from '../../core/models/transaction.model';
import { Category } from '../../core/models/category.model';

interface GoalItem {
  name: string;
  deadline: string;
  savedUp: number;
  goal: number;
  pct: number;
  color: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, NgApexchartsModule],
  styles: [`:host { display: block; height: 100%; }`],
  template: `
    <div class="flex flex-col gap-6" style="height: calc(100vh - 96px);">

      <!-- ── Header ── -->
      <div class="flex items-center justify-between shrink-0">
        <div>
          <h1 class="text-[26px] font-semibold text-white leading-tight">Dashboard</h1>
          <p class="text-[16px] font-medium text-[#b1b1b1] mt-1">Manage your payments and transactions in one click</p>
        </div>
        <div class="flex items-center gap-3">
          <button class="flex items-center gap-2 h-12 px-4 rounded-full border border-white/11 text-white text-sm hover:bg-white/5 transition-colors">
            <span class="material-icons text-[18px]">add</span>
            Add widget
          </button>
          <button class="flex items-center gap-2 h-12 px-4 rounded-full bg-white text-[#1e1e21] text-sm font-medium hover:bg-white/90 transition-colors">
            <span class="material-icons text-[18px]" style="color:#1e1e21">calendar_month</span>
            {{ dateRangeLabel }}
          </button>
        </div>
      </div>

      <!-- ── Body: 3 colunas ── -->
      <div class="flex gap-6 flex-1 min-h-0">

        <!-- ═══════════════════════════════════════════════════════════
             COL 1: Balance card (294px fixo)
        ════════════════════════════════════════════════════════════ -->
        <div class="w-[294px] shrink-0 bg-[#2e3137] rounded-3xl overflow-hidden flex flex-col">

          <!-- Total balance -->
          <div class="px-5 pt-6 pb-4">
            <p class="text-sm font-medium text-white/80">Total balance</p>
            <div class="flex items-center gap-3 mt-2">
              <span class="text-[28px] font-semibold text-white leading-none">{{ fmt(balance()) }}</span>
              <div class="flex items-center gap-1 px-2 py-1 rounded-full bg-[#00b934]/15">
                <span class="text-[#00b934] text-xs font-semibold">3.2</span>
                <span class="material-icons text-[#00b934] text-[12px]">arrow_upward</span>
              </div>
            </div>
          </div>

          <!-- Action buttons -->
          <div class="flex gap-3 px-5 pb-4">
            <button class="flex-1 h-12 rounded-full border border-white/11 text-white text-sm hover:bg-white/5 transition-colors">
              Deposit
            </button>
            <button class="flex-1 h-12 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-medium hover:opacity-90 transition-opacity">
              Transfer
            </button>
          </div>

          <!-- Divider -->
          <div class="h-px bg-white/10 mx-5"></div>

          <!-- Main / Credit balance -->
          <div class="flex px-5 py-4 gap-4">
            <div class="flex-1">
              <p class="text-sm font-medium text-white/80">Main balance</p>
              <p class="text-2xl font-semibold text-white mt-2">{{ fmt(summary()?.totalIncome ?? 0) }}</p>
            </div>
            <div class="flex-1">
              <p class="text-sm font-medium text-white/80">Credit balance</p>
              <p class="text-2xl font-semibold text-white mt-2">{{ fmt(summary()?.totalExpense ?? 0) }}</p>
            </div>
          </div>

          <!-- Credit utilization progress -->
          <div class="px-5 pb-6 flex flex-col gap-3 mt-auto">
            <div class="h-2 rounded-full bg-white/10 overflow-hidden">
              <div class="h-full rounded-full bg-[#fff27a] transition-all duration-700"
                   [style.width]="spendingPct() + '%'"></div>
            </div>
            <div class="flex justify-between text-sm font-semibold text-white/90">
              <span>{{ fmt(summary()?.totalExpense ?? 0) }} credit spent</span>
              <span>{{ spendingPct() | number:'1.0-0' }}%</span>
            </div>
          </div>
        </div>

        <!-- ═══════════════════════════════════════════════════════════
             COL 2: Charts + Goals + Spendings (flex-1)
        ════════════════════════════════════════════════════════════ -->
        <div class="flex flex-col gap-6 flex-1 min-w-0">

          <!-- COL2 TOP: Bar chart -->
          <div class="bg-[#2e3137] rounded-3xl px-5 py-6 flex flex-col gap-4 flex-1 min-h-0">

            <!-- Toggle + Year -->
            <div class="flex items-center justify-between shrink-0">
              <div class="flex items-center border border-white/11 rounded-full p-[2px]">
                <button (click)="chartMode.set('income')"
                        class="h-8 px-4 rounded-full text-sm transition-all"
                        [class]="chartMode() === 'income' ? 'bg-white text-[#1e1e21] font-medium' : 'text-white hover:text-white/80'">
                  Income
                </button>
                <button (click)="chartMode.set('expense')"
                        class="h-8 px-4 rounded-full text-sm transition-all"
                        [class]="chartMode() === 'expense' ? 'bg-white text-[#1e1e21] font-medium' : 'text-white hover:text-white/80'">
                  Outcome
                </button>
              </div>
              <button class="flex items-center gap-2 h-9 px-4 rounded-full border border-white/11 text-white text-sm">
                Year
                <span class="material-icons text-[14px]">expand_more</span>
              </button>
            </div>

            <!-- Chart -->
            <div class="flex-1 min-h-0">
              <apx-chart
                [series]="barSeries()"
                [chart]="barChartCfg"
                [plotOptions]="barPlotCfg"
                [dataLabels]="barDataLabels"
                [xaxis]="barXAxis"
                [yaxis]="barYAxis"
                [grid]="barGrid"
                [colors]="barColors()"
                [tooltip]="barTooltip"
                [legend]="barLegend">
              </apx-chart>
            </div>
          </div>

          <!-- COL2 BOTTOM: Financial Goals + Spendings (lado a lado) -->
          <div class="flex gap-6 shrink-0" style="height:348px">

            <!-- Financial Goals -->
            <div class="bg-[#2e3137] rounded-3xl px-5 py-6 flex-1 min-w-0 flex flex-col gap-4 overflow-hidden">

              <!-- Header -->
              <div class="flex items-center justify-between shrink-0">
                <h3 class="text-[18px] font-semibold text-white">Financial goals</h3>
                <button class="w-8 h-8 rounded-full border border-white/11 flex items-center justify-center hover:bg-white/5">
                  <span class="material-icons text-white/60 text-[14px]">arrow_forward_ios</span>
                </button>
              </div>

              <!-- Goals list -->
              <div class="flex flex-col flex-1 overflow-hidden justify-between">
                @for (goal of goals; track goal.name; let last = $last) {
                  <div class="flex items-center gap-3 py-3" [class]="!last ? 'border-b border-white/10' : ''">

                    <!-- Circular progress SVG -->
                    <div class="relative shrink-0 w-[56px] h-[56px] flex items-center justify-center">
                      <svg width="56" height="56" viewBox="0 0 56 56">
                        <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="5"/>
                        <circle cx="28" cy="28" r="22" fill="none"
                                [attr.stroke]="goal.color"
                                stroke-width="5"
                                stroke-linecap="round"
                                [attr.stroke-dasharray]="circleDash(goal.pct)"
                                stroke-dashoffset="0"
                                transform="rotate(-90 28 28)"/>
                      </svg>
                      <span class="absolute text-[10px] font-semibold text-white">{{ goal.pct }}%</span>
                    </div>

                    <!-- Name + deadline -->
                    <div class="flex flex-col gap-0.5 flex-1 min-w-0">
                      <p class="text-[15px] font-semibold text-white truncate">{{ goal.name }}</p>
                      <p class="text-[11px] font-medium text-[#b1b1b1]">{{ goal.deadline }}</p>
                    </div>

                    <!-- Saved up / Goal -->
                    <div class="flex gap-4 shrink-0">
                      <div class="flex flex-col gap-0.5">
                        <p class="text-[11px] font-medium text-[#b1b1b1]">Saved up</p>
                        <p class="text-[16px] font-semibold text-white">{{ fmtCompact(goal.savedUp) }}</p>
                      </div>
                      <div class="flex flex-col gap-0.5">
                        <p class="text-[11px] font-medium text-[#b1b1b1]">Goal</p>
                        <p class="text-[16px] font-semibold text-white">{{ fmtCompact(goal.goal) }}</p>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Your Spendings (donut) -->
            <div class="bg-[#2e3137] rounded-3xl w-[399px] shrink-0 px-5 py-6 flex flex-col justify-between">

              <!-- Header -->
              <div class="flex items-center justify-between shrink-0">
                <h3 class="text-[18px] font-semibold text-white">Your spendings</h3>
                <button class="flex items-center gap-2 h-9 px-4 rounded-full border border-white/11 text-white text-sm">
                  Month
                  <span class="material-icons text-[14px]">expand_more</span>
                </button>
              </div>

              <!-- Donut chart -->
              <div class="flex items-center justify-center flex-1">
                <apx-chart
                  [series]="donutSeries"
                  [chart]="donutChart"
                  [colors]="donutColors"
                  [plotOptions]="donutPlot"
                  [dataLabels]="donutDataLabels"
                  [legend]="donutLegend">
                </apx-chart>
              </div>

              <!-- Legend -->
              <div class="flex items-center justify-center gap-4 shrink-0">
                <div class="flex items-center gap-2">
                  <div class="w-2.5 h-2.5 rounded-full bg-[#fff27a]"></div>
                  <span class="text-[12px] font-medium text-white">Online payments</span>
                </div>
                <div class="flex items-center gap-2">
                  <div class="w-2.5 h-2.5 rounded-full bg-[#494c51]"></div>
                  <span class="text-[12px] font-medium text-white">Card payments</span>
                </div>
                <div class="flex items-center gap-2">
                  <div class="w-2.5 h-2.5 rounded-full bg-[#b1b1b1]"></div>
                  <span class="text-[12px] font-medium text-white">Transfer</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══════════════════════════════════════════════════════════
             COL 3: Cards + Recent Transactions + Daily Limit (349px)
        ════════════════════════════════════════════════════════════ -->
        <div class="w-[349px] shrink-0 flex flex-col gap-6">

          <!-- Your Cards -->
          <div class="bg-[#2e3137] rounded-3xl px-5 pt-6 pb-4 flex flex-col gap-4 overflow-hidden shrink-0" style="height:300px">

            <!-- Header -->
            <div class="flex items-center justify-between shrink-0">
              <h3 class="text-[22px] font-semibold text-white">Your cards</h3>
              <button class="w-8 h-8 rounded-full bg-[#fff27a] flex items-center justify-center hover:opacity-90">
                <span class="material-icons text-[#1e1e21] text-[16px]">add</span>
              </button>
            </div>

            <!-- Card stack -->
            <div class="relative flex-1 flex items-center justify-center">

              <!-- Ghost left -->
              <div class="absolute left-[-60px] w-[232px] h-[155px] bg-[#2e323a] rounded-[14px] opacity-60 shadow-lg"></div>

              <!-- Main card -->
              <div class="relative w-[280px] h-[185px] rounded-[16px] overflow-hidden bg-[#8b85c1] z-10 shadow-xl">
                <!-- Dark overlay bottom -->
                <div class="absolute bottom-0 left-0 right-0 h-12 bg-black/25"></div>

                <!-- Card number -->
                <div class="absolute top-[64px] left-4 right-4">
                  <p class="text-white text-[16px] font-extrabold tracking-[2px]">1253  5432  3521  3090</p>
                  <p class="text-white text-[11px] font-medium tracking-wider mt-1 opacity-80">National WBank</p>
                </div>

                <!-- Expiry -->
                <div class="absolute bottom-3.5 left-4 flex items-center gap-1">
                  <span class="text-white text-[11px] opacity-80">Exp</span>
                  <span class="text-white text-[11px] font-extrabold">09/24</span>
                </div>

                <!-- Mastercard logo (CSS circles) -->
                <div class="absolute bottom-3 right-4 flex">
                  <div class="w-7 h-7 rounded-full bg-[#eb001b] opacity-90"></div>
                  <div class="w-7 h-7 rounded-full bg-[#f79e1b] opacity-90 -ml-3.5"></div>
                </div>
              </div>

              <!-- Ghost right -->
              <div class="absolute right-[-60px] w-[232px] h-[155px] bg-[#2e323a] rounded-[14px] opacity-60 shadow-lg"></div>
            </div>
          </div>

          <!-- Recent Transactions (dados reais) -->
          <div class="bg-[#2e3137] rounded-3xl px-5 py-6 flex flex-col gap-4 flex-1 min-h-0">

            <!-- Header -->
            <div class="flex items-center justify-between shrink-0">
              <h3 class="text-[18px] font-semibold text-white">Recent transaction</h3>
              <a routerLink="/transactions"
                 class="w-8 h-8 rounded-full border border-white/11 flex items-center justify-center hover:bg-white/5 transition-colors">
                <span class="material-icons text-white/60 text-[14px]">arrow_forward_ios</span>
              </a>
            </div>

            <!-- Transaction list -->
            <div class="flex flex-col flex-1 min-h-0 overflow-y-auto">
              @if (recentTx().length === 0) {
                <p class="text-white/30 text-sm text-center pt-6">Nenhuma transação ainda</p>
              }
              @for (t of recentTx(); track t.id; let last = $last) {
                <div class="flex items-center justify-between py-3.5" [class]="!last ? 'border-b border-white/10' : ''">
                  <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                      <span class="material-icons text-white text-[16px]">{{ getCategoryIcon(t.categoryId) }}</span>
                    </div>
                    <div>
                      <p class="text-[15px] font-semibold text-white leading-tight">{{ t.description }}</p>
                      <p class="text-[11px] font-medium text-[#b1b1b1] mt-0.5">{{ t.date | date:'dd MMM' }}</p>
                    </div>
                  </div>
                  <span class="text-[15px] font-semibold"
                        [class]="t.type === 'INCOME' ? 'text-[#00b934]' : 'text-white'">
                    {{ t.type === 'INCOME' ? '+' : '-' }}{{ fmt(t.amount) }}
                  </span>
                </div>
              }
            </div>
          </div>

          <!-- Daily Transactions Limit -->
          <div class="relative bg-[#2e3137] rounded-3xl px-5 py-6 flex flex-col justify-between overflow-hidden shrink-0" style="height:168px">

            <!-- Gradient decoration (Figma) -->
            <div class="absolute -top-20 left-12 w-[363px] h-[360px] opacity-30 pointer-events-none"
                 style="background: radial-gradient(ellipse at center, #8b85c1 0%, transparent 70%); transform: rotate(-40deg);"></div>

            <!-- Title -->
            <h3 class="text-[18px] font-semibold text-white relative z-10">Daily transactions limit</h3>

            <!-- Progress + labels -->
            <div class="flex flex-col gap-3 relative z-10">
              <div class="h-2 rounded-full bg-white/15 overflow-hidden">
                <div class="h-full rounded-full bg-[#fff27a] transition-all duration-700"
                     [style.width]="dailyPct() + '%'"></div>
              </div>
              <div class="flex justify-between text-sm font-semibold text-white/80">
                <span>\${{ (dailySpent / 1000).toFixed(0) }},000 spent of \${{ (dailyLimit / 1000).toFixed(0) }},000</span>
                <span>{{ dailyPct() }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private categoryService    = inject(CategoryService);

  // ── State ────────────────────────────────────────────────────────────────────
  summary    = signal<MonthlySummary | null>(null);
  recentTx   = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  chartMode  = signal<'income' | 'expense'>('income');

  // Mock: Monthly bar data (sem API de histórico anual ainda)
  monthlyData = signal<{ income: number[]; expense: number[] }>({
    income:  [73, 59, 80, 81, 56, 80, 87, 92, 64, 72, 82, 60],
    expense: [40, 35, 55, 45, 38, 60, 50, 70, 42, 55, 48, 35],
  });

  // Mock: Financial goals (sem backend)
  goals: GoalItem[] = [
    { name: 'Buy iPhone 15',   deadline: 'Deadline: May 8, 2024',     savedUp: 360,    goal: 1200,   pct: 30, color: '#fff27a' },
    { name: 'Trip to Spain',   deadline: 'Deadline: August 16, 2024', savedUp: 3260,   goal: 3600,   pct: 90, color: '#00b934' },
    { name: 'For a new house', deadline: 'Deadline: May 12, 2025',    savedUp: 120300, goal: 180000, pct: 77, color: '#8b85c1' },
  ];

  // Mock: Daily limit
  dailySpent = 10000;
  dailyLimit = 12000;
  dailyPct   = computed(() => Math.round((this.dailySpent / this.dailyLimit) * 100));

  readonly currentYear   = new Date().getFullYear();
  readonly dateRangeLabel = 'May 01 - May 15';

  // ── Computed ─────────────────────────────────────────────────────────────────
  balance = computed(() =>
    (this.summary()?.totalIncome ?? 0) - (this.summary()?.totalExpense ?? 0)
  );

  spendingPct = computed(() => {
    const s = this.summary();
    if (!s || s.totalIncome === 0) return 0;
    return Math.min(100, Math.round((s.totalExpense / s.totalIncome) * 100));
  });

  // ── Helpers ──────────────────────────────────────────────────────────────────
  fmt(v: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v);
  }

  fmtCompact(v: number): string {
    if (v >= 1000) return '$' + (v / 1000).toFixed(0) + 'K';
    return '$' + v;
  }

  getCategoryIcon(categoryId: string | null): string {
    if (!categoryId) return 'payments';
    return this.categories().find(c => c.id === categoryId)?.icon ?? 'payments';
  }

  // SVG progress circle (r=22 → circumference ≈ 138.2)
  readonly circleCircumference = 2 * Math.PI * 22;
  circleDash(pct: number): string {
    const filled = (pct / 100) * this.circleCircumference;
    return `${filled} ${this.circleCircumference - filled}`;
  }

  // ── ApexCharts — Bar ─────────────────────────────────────────────────────────
  barSeries = computed<ApexAxisChartSeries>(() => {
    const data = this.chartMode() === 'income'
      ? this.monthlyData().income
      : this.monthlyData().expense;
    return [{ name: this.chartMode() === 'income' ? 'Income' : 'Expense', data }];
  });

  barColors = computed<string[]>(() => {
    const data = (this.barSeries()[0]?.data as number[]) ?? [];
    const max = Math.max(...data);
    return data.map(v => v === max ? '#fff27a' : '#494c51');
  });

  readonly barChartCfg: ApexChart = {
    type: 'bar', height: '100%', toolbar: { show: false },
    background: 'transparent', animations: { enabled: false },
    fontFamily: 'Manrope, sans-serif',
  };
  readonly barPlotCfg: ApexPlotOptions  = { bar: { borderRadius: 6, columnWidth: '60%', distributed: true } };
  readonly barDataLabels: ApexDataLabels = { enabled: false };
  readonly barXAxis: ApexXAxis = {
    categories: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    labels: { style: { colors: 'rgba(255,255,255,0.5)', fontFamily: 'Manrope', fontSize: '13px' } },
    axisBorder: { show: false }, axisTicks: { show: false },
  };
  readonly barYAxis: ApexYAxis = {
    min: 0, max: 100, tickAmount: 5,
    labels: {
      style: { colors: 'rgba(255,255,255,0.5)', fontFamily: 'Manrope', fontSize: '13px' },
      formatter: (v: number) => '$' + v + 'K',
    },
  };
  readonly barGrid: ApexGrid = {
    borderColor: 'rgba(255,255,255,0.06)', strokeDashArray: 4,
    xaxis: { lines: { show: false } }, yaxis: { lines: { show: true } },
  };
  readonly barTooltip: ApexTooltip  = { theme: 'dark', y: { formatter: (v: number) => '$' + v + 'K' } };
  readonly barLegend:  ApexLegend   = { show: false };

  // ── ApexCharts — Donut ───────────────────────────────────────────────────────
  readonly donutSeries: ApexNonAxisChartSeries = [35, 45, 20];
  readonly donutColors = ['#fff27a', '#494c51', '#b1b1b1'];
  readonly donutChart: ApexChart = {
    type: 'donut', height: 200, background: 'transparent',
    toolbar: { show: false }, fontFamily: 'Manrope, sans-serif',
  };
  readonly donutPlot: ApexPlotOptions = {
    pie: { donut: { size: '70%', background: 'transparent' } },
  };
  readonly donutDataLabels: ApexDataLabels = { enabled: false };
  readonly donutLegend: ApexLegend = { show: false };

  // ── Lifecycle ────────────────────────────────────────────────────────────────
  ngOnInit() {
    const m = new Date().getMonth() + 1;
    const y = this.currentYear;
    this.categoryService.getAll().subscribe({ next: c => this.categories.set(c) });
    this.transactionService.getMonthlySummary(m, y).subscribe({ next: s => this.summary.set(s) });
    this.transactionService.getRecent(4).subscribe({ next: t => this.recentTx.set(t) });
  }
}
