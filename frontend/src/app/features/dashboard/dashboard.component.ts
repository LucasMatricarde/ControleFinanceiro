import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { NgApexchartsModule } from 'ng-apexcharts';
import { ApexChart, ApexNonAxisChartSeries, ApexPlotOptions, ApexDataLabels,
         ApexXAxis, ApexYAxis, ApexGrid, ApexFill, ApexTooltip, ApexStroke,
         ApexAxisChartSeries, ApexLegend, ApexResponsive } from 'ng-apexcharts';
import { TransactionService } from '../../core/services/transaction.service';
import { CategoryService } from '../../core/services/category.service';
import { AuthService } from '../../core/auth/auth.service';
import { Transaction, MonthlySummary } from '../../core/models/transaction.model';
import { Category } from '../../core/models/category.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, CurrencyPipe, DatePipe, NgApexchartsModule],
  template: `
    <div class="h-full flex flex-col gap-5">

      <!-- Header row -->
      <div class="flex items-start justify-between shrink-0">
        <div>
          <h1 class="text-2xl font-bold text-white">Dashboard</h1>
          <p class="text-sm text-[#b1b1b1] mt-1">Gerencie seus pagamentos e transações</p>
        </div>
        <div class="flex items-center gap-3">
          <button class="flex items-center gap-2 h-11 px-4 rounded-full border border-white/10 text-white text-sm hover:bg-white/5 transition-colors">
            <mat-icon class="text-[18px]">add</mat-icon>
            Adicionar widget
          </button>
          <button class="flex items-center gap-2 h-11 px-4 rounded-full bg-white text-[#1e1e21] text-sm font-medium hover:bg-white/90 transition-colors">
            <mat-icon class="text-[18px]">calendar_month</mat-icon>
            {{ currentMonthLabel }} {{ currentYear }}
          </button>
        </div>
      </div>

      <!-- 3-column layout -->
      <div class="flex gap-5 flex-1 min-h-0">

        <!-- ── LEFT COLUMN ── -->
        <div class="flex flex-col gap-5 w-[280px] shrink-0">

          <!-- Balance card -->
          <div class="bg-[#2e3137] rounded-3xl p-5 flex-1 flex flex-col gap-4">
            <div>
              <p class="text-sm text-white/70 font-medium">Saldo total</p>
              <div class="flex items-center gap-3 mt-1">
                <span class="text-3xl font-bold text-white">
                  {{ (summary()?.totalIncome ?? 0) - (summary()?.totalExpense ?? 0) | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                </span>
                @if (balancePositive()) {
                  <span class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00b934]/15 text-[#00b934] text-xs font-semibold">
                    <mat-icon class="text-[14px]">trending_up</mat-icon>
                    positivo
                  </span>
                }
              </div>
            </div>

            <!-- Divider -->
            <div class="h-px bg-white/10"></div>

            <!-- Action buttons -->
            <div class="flex gap-3">
              <button class="flex-1 h-11 rounded-full border border-white/10 text-white text-sm hover:bg-white/5 transition-colors">
                Depósito
              </button>
              <button class="flex-1 h-11 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-medium hover:opacity-90 transition-opacity">
                Transferir
              </button>
            </div>

            <!-- Divider -->
            <div class="h-px bg-white/10"></div>

            <!-- Summary row -->
            <div class="flex justify-between">
              <div>
                <p class="text-xs text-white/60 font-medium">Receitas</p>
                <p class="text-lg font-bold text-white mt-1">
                  {{ summary()?.totalIncome ?? 0 | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                </p>
              </div>
              <div>
                <p class="text-xs text-white/60 font-medium">Despesas</p>
                <p class="text-lg font-bold text-white mt-1">
                  {{ summary()?.totalExpense ?? 0 | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                </p>
              </div>
            </div>

            <!-- Progress bar -->
            @if (summary() && (summary()!.totalIncome + summary()!.totalExpense) > 0) {
              <div class="flex flex-col gap-2">
                <div class="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div class="h-full bg-[#fff27a] rounded-full transition-all duration-500"
                       [style.width.%]="spendingPercent()"></div>
                </div>
                <div class="flex justify-between text-xs font-semibold text-white/80">
                  <span>{{ spendingPercent() | number:'1.0-0' }}% gasto</span>
                  <span>{{ 100 - spendingPercent() | number:'1.0-0' }}% poupado</span>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- ── MIDDLE COLUMN ── -->
        <div class="flex flex-col gap-5 flex-1 min-w-0">

          <!-- Income / Outcome bar chart -->
          <div class="bg-[#2e3137] rounded-3xl p-5 flex-1 flex flex-col gap-4">
            <div class="flex items-center justify-between shrink-0">
              <div class="flex items-center gap-1 border border-white/10 rounded-full p-0.5">
                <button (click)="chartMode.set('income')"
                        class="h-8 px-4 rounded-full text-sm transition-colors"
                        [class]="chartMode() === 'income' ? 'bg-white text-[#1e1e21] font-medium' : 'text-white'">
                  Receitas
                </button>
                <button (click)="chartMode.set('expense')"
                        class="h-8 px-4 rounded-full text-sm transition-colors"
                        [class]="chartMode() === 'expense' ? 'bg-white text-[#1e1e21] font-medium' : 'text-white'">
                  Despesas
                </button>
              </div>
              <span class="text-sm text-white border border-white/10 rounded-full px-4 h-9 flex items-center gap-1">
                {{ currentMonthLabel }} {{ currentYear }}
              </span>
            </div>

            <!-- Chart area -->
            <div class="flex-1 min-h-0">
              @if (barChartOptions()) {
                <apx-chart
                  [series]="barChartOptions()!.series"
                  [chart]="barChartOptions()!.chart"
                  [plotOptions]="barChartOptions()!.plotOptions"
                  [dataLabels]="barChartOptions()!.dataLabels"
                  [xaxis]="barChartOptions()!.xaxis"
                  [yaxis]="barChartOptions()!.yaxis"
                  [grid]="barChartOptions()!.grid"
                  [fill]="barChartOptions()!.fill"
                  [tooltip]="barChartOptions()!.tooltip"
                  [colors]="barChartOptions()!.colors">
                </apx-chart>
              } @else {
                <div class="flex items-center justify-center h-full">
                  <p class="text-white/40 text-sm">Nenhum dado para exibir</p>
                </div>
              }
            </div>
          </div>

          <!-- Bottom row: Recent transactions -->
          <div class="bg-[#2e3137] rounded-3xl p-5 h-[200px] flex flex-col gap-3">
            <div class="flex items-center justify-between shrink-0">
              <p class="text-base font-semibold text-white">Últimas transações</p>
              <a routerLink="/transactions"
                 class="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
                <mat-icon class="text-white text-[16px]">arrow_forward</mat-icon>
              </a>
            </div>
            <div class="flex-1 overflow-y-auto space-y-2 min-h-0">
              @if (recentTransactions().length === 0) {
                <div class="flex items-center justify-center h-full">
                  <p class="text-white/30 text-sm">Nenhuma transação</p>
                </div>
              }
              @for (t of recentTransactions().slice(0, 3); track t.id) {
                <div class="flex items-center justify-between py-1.5 border-b border-white/5">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                      <mat-icon class="text-[16px] text-white/70">
                        {{ t.type === 'INCOME' ? 'arrow_downward' : 'arrow_upward' }}
                      </mat-icon>
                    </div>
                    <div>
                      <p class="text-sm font-semibold text-white leading-none">{{ t.description }}</p>
                      <p class="text-xs text-[#b1b1b1] mt-0.5">{{ t.date | date:'dd MMM':'':'pt-BR' }}</p>
                    </div>
                  </div>
                  <span class="text-sm font-semibold"
                        [class]="t.type === 'INCOME' ? 'text-[#00b934]' : 'text-white'">
                    {{ t.type === 'INCOME' ? '+' : '-' }}{{ t.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
                  </span>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- ── RIGHT COLUMN ── -->
        <div class="flex flex-col gap-5 w-[320px] shrink-0">

          <!-- Categories donut -->
          <div class="bg-[#2e3137] rounded-3xl p-5 flex-1 flex flex-col gap-3">
            <div class="flex items-center justify-between shrink-0">
              <p class="text-base font-semibold text-white">Gastos por categoria</p>
              <button class="flex items-center gap-1 border border-white/10 rounded-full px-3 h-8 text-white text-xs hover:bg-white/5">
                Mês
                <mat-icon class="text-[14px]">expand_more</mat-icon>
              </button>
            </div>

            @if (donutChartOptions()) {
              <div class="flex justify-center">
                <apx-chart
                  [series]="donutChartOptions()!.series"
                  [chart]="donutChartOptions()!.chart"
                  [labels]="donutChartOptions()!.labels"
                  [colors]="donutChartOptions()!.colors"
                  [legend]="donutChartOptions()!.legend"
                  [dataLabels]="donutChartOptions()!.dataLabels"
                  [plotOptions]="donutChartOptions()!.plotOptions"
                  [stroke]="donutChartOptions()!.stroke"
                  [responsive]="donutChartOptions()!.responsive">
                </apx-chart>
              </div>
            } @else {
              <div class="flex items-center justify-center flex-1">
                <p class="text-white/30 text-sm">Sem dados de categoria</p>
              </div>
            }
          </div>

          <!-- Daily limit card -->
          <div class="bg-[#2e3137] rounded-3xl p-5 h-[140px] flex flex-col justify-between relative overflow-hidden">
            <!-- Decorative blob -->
            <div class="absolute -top-10 -right-10 w-40 h-40 rounded-full"
                 style="background: radial-gradient(circle, rgba(255,242,122,0.15) 0%, transparent 70%)"></div>

            <p class="text-base font-semibold text-white relative z-10">Limite diário de transações</p>

            <div class="flex flex-col gap-2 relative z-10">
              <div class="h-2 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm">
                <div class="h-full bg-[#fff27a] rounded-full"
                     [style.width.%]="spendingPercent()"></div>
              </div>
              <div class="flex justify-between text-xs font-semibold text-white/70">
                <span>{{ summary()?.totalExpense ?? 0 | currency:'BRL':'symbol':'1.2-2':'pt-BR' }} gasto</span>
                <span>{{ spendingPercent() | number:'1.0-0' }}%</span>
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
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);

  summary = signal<MonthlySummary | null>(null);
  recentTransactions = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  monthlyTransactions = signal<Transaction[]>([]);
  chartMode = signal<'income' | 'expense'>('income');

  currentMonth = new Date().getMonth() + 1;
  currentYear = new Date().getFullYear();

  monthNames = [
    'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
    'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
  ];

  get currentMonthLabel() { return this.monthNames[this.currentMonth - 1]; }

  balancePositive = computed(() => {
    const s = this.summary();
    return s ? (s.totalIncome - s.totalExpense) >= 0 : true;
  });

  spendingPercent = computed(() => {
    const s = this.summary();
    if (!s || s.totalIncome === 0) return 0;
    return Math.min(100, (s.totalExpense / s.totalIncome) * 100);
  });

  barChartOptions = computed(() => {
    const txs = this.monthlyTransactions();
    const mode = this.chartMode();
    if (txs.length === 0) return null;

    // Group by day of month
    const days: Record<number, number> = {};
    txs.filter(t => t.type === (mode === 'income' ? 'INCOME' : 'EXPENSE'))
       .forEach(t => {
         const day = new Date(t.date + 'T00:00:00').getDate();
         days[day] = (days[day] ?? 0) + t.amount;
       });

    const daysInMonth = new Date(this.currentYear, this.currentMonth, 0).getDate();
    const categories: string[] = [];
    const data: number[] = [];
    const colors: string[] = [];
    const accentColor = '#fff27a';
    const baseColor = '#494c51';
    let maxDay = 0;
    let maxVal = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const val = days[d] ?? 0;
      if (val > maxVal) { maxVal = val; maxDay = d; }
    }

    for (let d = 1; d <= daysInMonth; d++) {
      categories.push(d === 1 || d % 5 === 0 ? `${d}` : '');
      data.push(days[d] ?? 0);
      colors.push(d === maxDay ? accentColor : baseColor);
    }

    return {
      series: [{ name: mode === 'income' ? 'Receitas' : 'Despesas', data }] as ApexAxisChartSeries,
      chart: {
        type: 'bar',
        height: '100%',
        toolbar: { show: false },
        background: 'transparent',
        foreColor: 'rgba(255,255,255,0.6)',
        fontFamily: 'Manrope, sans-serif',
      } as ApexChart,
      plotOptions: {
        bar: {
          borderRadius: 6,
          columnWidth: '60%',
          distributed: true,
        }
      } as ApexPlotOptions,
      dataLabels: { enabled: false } as ApexDataLabels,
      xaxis: {
        categories,
        labels: { style: { colors: Array(daysInMonth).fill('rgba(255,255,255,0.5)'), fontSize: '11px' } },
        axisBorder: { show: false },
        axisTicks: { show: false },
      } as ApexXAxis,
      yaxis: {
        show: false,
      } as ApexYAxis,
      grid: {
        borderColor: 'rgba(255,255,255,0.06)',
        strokeDashArray: 4,
        yaxis: { lines: { show: true } },
        xaxis: { lines: { show: false } },
      } as ApexGrid,
      fill: { opacity: 1 } as ApexFill,
      tooltip: {
        theme: 'dark',
        y: { formatter: (val: number) => `R$ ${val.toFixed(2)}` },
      } as ApexTooltip,
      colors,
      legend: { show: false },
    };
  });

  donutChartOptions = computed(() => {
    const cats = this.categories();
    const txs = this.monthlyTransactions().filter(t => t.type === 'EXPENSE' && t.categoryId);
    if (txs.length === 0) return null;

    const grouped: Record<string, number> = {};
    txs.forEach(t => {
      grouped[t.categoryId!] = (grouped[t.categoryId!] ?? 0) + t.amount;
    });

    const entries = Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const labels = entries.map(([id]) => cats.find(c => c.id === id)?.name ?? 'Outros');
    const series = entries.map(([, val]) => val);
    const palette = ['#fff27a', '#8b85c1', '#00b934', '#fb5d5d', '#60a5fa'];

    return {
      series: series as ApexNonAxisChartSeries,
      chart: {
        type: 'donut',
        height: 220,
        background: 'transparent',
        fontFamily: 'Manrope, sans-serif',
      } as ApexChart,
      labels,
      colors: palette.slice(0, series.length),
      legend: {
        show: true,
        position: 'bottom',
        labels: { colors: 'rgba(255,255,255,0.7)' },
        fontSize: '11px',
      } as ApexLegend,
      dataLabels: { enabled: false } as ApexDataLabels,
      plotOptions: {
        pie: {
          donut: {
            size: '70%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Total',
                color: 'rgba(255,255,255,0.6)',
                formatter: (w: any) => {
                  const total = w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0);
                  return `R$ ${total.toFixed(0)}`;
                },
              },
              value: { color: '#ffffff', fontSize: '14px', fontWeight: '600' },
              name: { color: 'rgba(255,255,255,0.5)' },
            },
          },
        },
      } as ApexPlotOptions,
      stroke: { width: 2, colors: ['#2e3137'] } as ApexStroke,
      responsive: [{
        breakpoint: 480,
        options: { chart: { height: 180 } }
      }] as ApexResponsive[],
      tooltip: {
        theme: 'dark',
        y: { formatter: (val: number) => `R$ ${val.toFixed(2)}` },
      } as ApexTooltip,
    };
  });

  ngOnInit() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });

    this.transactionService.getMonthlySummary(this.currentMonth, this.currentYear).subscribe({
      next: (s) => this.summary.set(s),
    });

    this.transactionService.getRecent(8).subscribe({
      next: (t) => this.recentTransactions.set(t),
    });

    this.transactionService.getByMonthYear(this.currentMonth, this.currentYear).subscribe({
      next: (t) => this.monthlyTransactions.set(t),
    });
  }
}
