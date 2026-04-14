# Dashboard Figma-Exact Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reescrever o dashboard para corresponder pixel-a-pixel ao design Figma "Finance Dashboard" (node 1:197).

**Architecture:** O dashboard.component.ts é reescrito inteiramente com 3 colunas fixas matching o Figma. O shell.component.ts recebe wallet button e notification badge. Dados reais vêm do backend existente; seções sem backend (cards, goals, daily limit) usam mock data estática.

**Tech Stack:** Angular 21 standalone, Tailwind CSS, ApexCharts (ng-apexcharts), SVG inline para progress circles, Material Icons.

**Referência visual:** https://www.figma.com/design/4Ky9YyQUCQn9fMFNWlHCX6/Finance-Dashboard--Community-?node-id=1-197

**Design tokens extraídos do Figma:**
- Background: `#1e1e21`
- Panel: `#2e3137`
- Bar chart gray: `#494c51`
- Accent yellow: `#fff27a`
- Success green: `#00b934`
- Danger red: `#fb5d5d`
- Muted text: `#b1b1b1`
- Border: `rgba(255,255,255,0.11)`
- Font: Manrope

---

## Layout do Figma (para referência)

```
┌─────────────────────────────────────────────────────────────┐
│  Topbar (pill): Logo | Search | Bell+badge | Wallet | Avatar │
├──────────┬──────────────────────────────────┬───────────────┤
│          │  Dashboard  [+Add widget] [Date] │               │
│ Sidebar  ├─────────────┬────────────────────┤  Your cards   │
│ icon-    │ Balance     │  Bar chart         │  (349px)      │
│ only     │ card        │  Income/Outcome    │               │
│ (72px)   │ (294px)     │  Year selector     ├───────────────┤
│          │             │  12 bars + labels  │  Recent       │
│          ├─────────────┴────────────────────┤  transactions │
│          │ Financial goals   │ Your spendings│  (4 items)   │
│          │ (flex-1)          │ donut (399px) ├───────────────┤
│          │ 3 goals circular  │               │  Daily limit  │
│          │ progress + data   │               │  gradient bg  │
└──────────┴───────────────────┴───────────────┴───────────────┘
```

---

## Arquivos modificados

| Arquivo | Ação |
|---------|------|
| `frontend/src/app/core/layout/shell/shell.component.ts` | Adicionar wallet button + notification badge |
| `frontend/src/app/features/dashboard/dashboard.component.ts` | Reescrita completa |

---

## Task 1: Atualizar Shell — Wallet button + Notification badge

**Arquivo:** `frontend/src/app/core/layout/shell/shell.component.ts`

No Figma, o topbar tem:
1. Bell icon com badge vermelho "2" no canto superior direito
2. Botão "Wallet" com ícone de carteira (text + icon)
3. Avatar do usuário

- [ ] **1.1 Ler o arquivo atual**

```bash
cat frontend/src/app/core/layout/shell/shell.component.ts
```

- [ ] **1.2 Substituir a seção de botões do topbar**

Localizar no template o bloco `<div class="flex items-center gap-2">` e substituir por:

```html
<div class="flex items-center gap-2">
  <!-- Search -->
  <button class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
    <span class="material-icons text-white text-[20px]">search</span>
  </button>

  <!-- Bell com badge -->
  <div class="relative">
    <button class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors">
      <span class="material-icons text-white text-[20px]">notifications</span>
    </button>
    <div class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#fb5d5d] flex items-center justify-center">
      <span class="text-white text-[10px] font-bold leading-none">2</span>
    </div>
  </div>

  <!-- Wallet button -->
  <button class="flex items-center gap-2 h-10 px-4 rounded-full border border-white/10 text-white text-sm font-medium hover:bg-white/5 transition-colors">
    <span class="material-icons text-[18px]">account_balance_wallet</span>
    Wallet
  </button>

  <!-- User avatar -->
  @if (authService.currentUser(); as user) {
    <div class="flex items-center gap-2 border border-white/10 rounded-full pl-2 pr-4 h-10">
      <div class="w-7 h-7 rounded-full bg-[#8b85c1] flex items-center justify-center text-white text-xs font-bold shrink-0">
        {{ user.name.charAt(0).toUpperCase() }}
      </div>
      <span class="text-sm text-white font-medium">{{ user.name.split(' ')[0] }}</span>
    </div>
  }
</div>
```

- [ ] **1.3 Verificar no browser**

Abrir `http://localhost:4200` e confirmar que o topbar mostra: search → bell com badge vermelho "2" → "Wallet" button → avatar.

- [ ] **1.4 Commit**

```bash
cd /home/lucas/ProjetosPessoais/ControleFinanceiro
git add frontend/src/app/core/layout/shell/shell.component.ts
git commit -m "feat: add wallet button and notification badge to topbar"
```

---

## Task 2: Dashboard — Estrutura principal e header

**Arquivo:** `frontend/src/app/features/dashboard/dashboard.component.ts`

Esta task substitui o arquivo inteiro. As tasks subsequentes adicionam seções dentro da estrutura criada aqui.

- [ ] **2.1 Substituir o arquivo inteiro com a estrutura base**

```typescript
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
import { forkJoin } from 'rxjs';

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
    <div class="flex flex-col h-full gap-6">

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

        <!-- COL 1: Balance (294px fixo) -->
        <!-- INSERIDO NA TASK 3 -->
        <div class="w-[294px] shrink-0"><!-- col1 --></div>

        <!-- COL 2: Charts + Goals + Spendings (flex-1) -->
        <div class="flex flex-col gap-6 flex-1 min-w-0">

          <!-- COL2 TOP: Bar chart -->
          <!-- INSERIDO NA TASK 4 -->
          <div class="bg-[#2e3137] rounded-3xl p-6 flex flex-col gap-6 flex-1 min-h-0"><!-- bar chart --></div>

          <!-- COL2 BOTTOM: Goals + Spendings lado a lado -->
          <div class="flex gap-6 shrink-0" style="height:348px">
            <!-- INSERIDO NAS TASKS 5 e 6 -->
            <div class="bg-[#2e3137] rounded-3xl flex-1 min-w-0"><!-- goals --></div>
            <div class="bg-[#2e3137] rounded-3xl w-[399px] shrink-0"><!-- spendings --></div>
          </div>
        </div>

        <!-- COL 3: Cards + Transactions + Daily limit (349px fixo) -->
        <div class="w-[349px] shrink-0 flex flex-col gap-6 h-full">
          <!-- INSERIDO NAS TASKS 7, 8, 9 -->
          <div class="bg-[#2e3137] rounded-3xl flex-1"><!-- cards --></div>
          <div class="bg-[#2e3137] rounded-3xl" style="height:180px"><!-- daily limit --></div>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private categoryService    = inject(CategoryService);

  // State
  summary          = signal<MonthlySummary | null>(null);
  recentTx         = signal<Transaction[]>([]);
  categories       = signal<Category[]>([]);
  chartMode        = signal<'income' | 'expense'>('income');
  monthlyData      = signal<{ income: number[]; expense: number[] }>({
    income:  [73, 59, 80, 81, 56, 80, 87, 92, 64, 72, 82, 60],
    expense: [40, 35, 55, 45, 38, 60, 50, 70, 42, 55, 48, 35],
  });

  // Mock: Goals (sem backend ainda)
  goals: GoalItem[] = [
    { name: 'Buy iPhone 15',   deadline: 'Deadline: May 8, 2024',    savedUp: 360,     goal: 1200,   pct: 30, color: '#fff27a' },
    { name: 'Trip to Spain',   deadline: 'Deadline: August 16, 2024', savedUp: 3260,    goal: 3600,   pct: 90, color: '#00b934' },
    { name: 'For a new house', deadline: 'Deadline: May 12, 2025',   savedUp: 120300,  goal: 180000, pct: 77, color: '#8b85c1' },
  ];

  // Mock: Daily limit
  dailySpent  = 10000;
  dailyLimit  = 12000;
  dailyPct    = computed(() => Math.round((this.dailySpent / this.dailyLimit) * 100));

  readonly currentYear = new Date().getFullYear();
  readonly dateRangeLabel = 'May 01 - May 15';

  balance = computed(() => this.summary()?.balance ?? 0);
  spendingPct = computed(() => {
    const s = this.summary();
    if (!s || s.totalIncome === 0) return 0;
    return Math.min(100, Math.round((s.totalExpense / s.totalIncome) * 100));
  });

  fmt(v: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v);
  }

  fmtCompact(v: number): string {
    if (v >= 1000) return '$' + (v / 1000).toFixed(0) + 'K';
    return '$' + v;
  }

  ngOnInit() {
    const m = new Date().getMonth() + 1;
    const y = this.currentYear;
    forkJoin({
      summary: this.transactionService.getMonthlySummary(m, y),
      recent:  this.transactionService.getByMonthYear(m, y),
      cats:    this.categoryService.getAll(),
    }).subscribe({
      next: ({ summary, recent, cats }) => {
        this.summary.set(summary);
        this.recentTx.set(recent.slice(0, 4));
        this.categories.set(cats);
      },
    });
  }

  getCategoryIcon(categoryId: string | null): string {
    if (!categoryId) return 'payments';
    return this.categories().find(c => c.id === categoryId)?.icon ?? 'payments';
  }

  // Circumference para progress circle (r=24)
  circleCircumference = 2 * Math.PI * 24; // ≈ 150.8
  circleDash(pct: number): string {
    const filled = (pct / 100) * this.circleCircumference;
    return `${filled} ${this.circleCircumference - filled}`;
  }

  // ApexCharts — Bar chart
  get barSeries(): ApexAxisChartSeries {
    const data = this.chartMode() === 'income'
      ? this.monthlyData().income
      : this.monthlyData().expense;
    return [{ name: this.chartMode() === 'income' ? 'Income' : 'Expense', data }];
  }

  get barColors(): string[] {
    const data = this.chartMode() === 'income'
      ? this.monthlyData().income
      : this.monthlyData().expense;
    const max = Math.max(...data);
    return data.map(v => v === max ? '#fff27a' : '#494c51');
  }

  readonly barChart: ApexChart = {
    type: 'bar', height: '100%', toolbar: { show: false },
    background: 'transparent', animations: { enabled: false },
  };
  readonly barPlot: ApexPlotOptions = {
    bar: { borderRadius: 6, columnWidth: '60%', distributed: true },
  };
  readonly barDataLabels: ApexDataLabels = { enabled: false };
  readonly barXAxis: ApexXAxis = {
    categories: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    labels: { style: { colors: 'rgba(255,255,255,0.5)', fontFamily: 'Manrope', fontSize: '13px' } },
    axisBorder: { show: false }, axisTicks: { show: false },
  };
  readonly barYAxis: ApexYAxis = {
    min: 0, max: 100,
    tickAmount: 5,
    labels: {
      style: { colors: 'rgba(255,255,255,0.5)', fontFamily: 'Manrope', fontSize: '13px' },
      formatter: (v) => '$' + v + 'K',
    },
  };
  readonly barGrid: ApexGrid = {
    borderColor: 'rgba(255,255,255,0.06)',
    strokeDashArray: 4,
    xaxis: { lines: { show: false } },
    yaxis: { lines: { show: true } },
  };
  readonly barTooltip: ApexTooltip = {
    theme: 'dark',
    y: { formatter: (v) => '$' + v + 'K' },
  };
  readonly barLegend: ApexLegend = { show: false };

  // ApexCharts — Donut
  get donutSeries(): ApexNonAxisChartSeries {
    const expense = this.summary()?.totalExpense ?? 0;
    if (expense === 0) return [35, 45, 20];
    return [35, 45, 20]; // mock proporcional — sem API de categoria por tipo
  }

  readonly donutChart: ApexChart = {
    type: 'donut', height: 200, background: 'transparent',
    toolbar: { show: false },
  };
  readonly donutColors = ['#fff27a', '#494c51', '#b1b1b1'];
  readonly donutPlot: ApexPlotOptions = {
    pie: { donut: { size: '70%', background: 'transparent' } },
  };
  readonly donutDataLabels: ApexDataLabels = { enabled: false };
  readonly donutLegend: ApexLegend = { show: false };
}
```

- [ ] **2.2 Verificar que compila sem erros**

```bash
cd /home/lucas/ProjetosPessoais/ControleFinanceiro/frontend
npx ng build --configuration development 2>&1 | tail -20
```

Esperado: nenhum erro de compilação TypeScript.

- [ ] **2.3 Verificar no browser que a estrutura de 3 colunas renderiza**

Abrir `http://localhost:4200/dashboard` e confirmar que as 3 colunas aparecem (mesmo que com placeholders).

---

## Task 3: COL 1 — Balance Card

Substituir `<div class="w-[294px] shrink-0"><!-- col1 --></div>` pelo card completo.

- [ ] **3.1 Substituir o placeholder da col1 pelo balance card**

```html
<!-- COL 1: Balance (294px fixo) -->
<div class="w-[294px] shrink-0 bg-[#2e3137] rounded-3xl overflow-hidden relative flex flex-col">

  <!-- Total balance -->
  <div class="px-4 pt-6 pb-4">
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
  <div class="flex gap-3 px-4 pb-4">
    <button class="flex-1 h-12 rounded-full border border-white/11 text-white text-sm hover:bg-white/5 transition-colors">
      Deposit
    </button>
    <button class="flex-1 h-12 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-medium hover:opacity-90 transition-opacity">
      Transfer
    </button>
  </div>

  <!-- Divider -->
  <div class="h-px bg-white/10 mx-4"></div>

  <!-- Main / Credit balance -->
  <div class="flex px-4 py-4 gap-4">
    <div class="flex-1">
      <p class="text-sm font-medium text-white/80">Main balance</p>
      <p class="text-2xl font-semibold text-white mt-2">{{ fmt((summary()?.totalIncome ?? 0) - (summary()?.totalExpense ?? 0)) }}</p>
    </div>
    <div class="flex-1">
      <p class="text-sm font-medium text-white/80">Credit balance</p>
      <p class="text-2xl font-semibold text-white mt-2">$5,000</p>
    </div>
  </div>

  <!-- Credit utilization progress -->
  <div class="px-4 pb-6 flex flex-col gap-3">
    <div class="h-2 rounded-full bg-white/10 overflow-hidden">
      <div class="h-full rounded-full bg-[#fff27a]"
           [style.width]="spendingPct() + '%'"></div>
    </div>
    <div class="flex justify-between text-sm font-semibold text-white/90">
      <span>{{ fmt(summary()?.totalExpense ?? 0) }} credit spent</span>
      <span>{{ spendingPct() }}%</span>
    </div>
  </div>
</div>
```

- [ ] **3.2 Verificar no browser**

O painel esquerdo deve mostrar: saldo, badge 3.2%, botões Deposit/Transfer, divider, Main/Credit balance, progress bar.

---

## Task 4: COL 2 TOP — Bar Chart (Income / Outcome)

Substituir `<div class="bg-[#2e3137] rounded-3xl p-6 flex flex-col gap-6 flex-1 min-h-0"><!-- bar chart --></div>` pelo chart completo.

- [ ] **4.1 Substituir o placeholder pelo bar chart**

```html
<!-- COL2 TOP: Bar chart -->
<div class="bg-[#2e3137] rounded-3xl px-4 py-6 flex flex-col gap-6 flex-1 min-h-0">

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
      <span class="material-icons text-[14px] rotate-90">arrow_forward_ios</span>
    </button>
  </div>

  <!-- Chart -->
  <div class="flex-1 min-h-0">
    <apx-chart
      [series]="barSeries"
      [chart]="barChart"
      [plotOptions]="barPlot"
      [dataLabels]="barDataLabels"
      [xaxis]="barXAxis"
      [yaxis]="barYAxis"
      [grid]="barGrid"
      [colors]="barColors"
      [tooltip]="barTooltip"
      [legend]="barLegend">
    </apx-chart>
  </div>
</div>
```

- [ ] **4.2 Verificar no browser**

O gráfico deve mostrar 12 barras verticais com Y-axis "$0K–$100K", toggle Income/Outcome funcional, barra mais alta em amarelo.

---

## Task 5: COL 2 BOTTOM LEFT — Financial Goals

Substituir `<div class="bg-[#2e3137] rounded-3xl flex-1 min-w-0"><!-- goals --></div>`.

- [ ] **5.1 Substituir o placeholder por Financial Goals**

```html
<!-- Financial Goals -->
<div class="bg-[#2e3137] rounded-3xl px-4 py-6 flex-1 min-w-0 overflow-hidden flex flex-col gap-4">

  <!-- Header -->
  <div class="flex items-center justify-between shrink-0">
    <h3 class="text-[18px] font-semibold text-white">Financial goals</h3>
    <button class="w-8 h-8 rounded-full border border-white/11 flex items-center justify-center hover:bg-white/5">
      <span class="material-icons text-white/60 text-[14px]">arrow_forward_ios</span>
    </button>
  </div>

  <!-- Goals list -->
  <div class="flex flex-col gap-0 flex-1 overflow-hidden">
    @for (goal of goals; track goal.name; let last = $last) {
      <div class="flex items-center gap-3 py-4" [class]="!last ? 'border-b border-white/10' : ''">

        <!-- Circular progress (SVG) -->
        <div class="relative shrink-0 w-[60px] h-[60px] flex items-center justify-center">
          <svg width="60" height="60" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="5"/>
            <circle cx="30" cy="30" r="24" fill="none"
                    [attr.stroke]="goal.color"
                    stroke-width="5"
                    stroke-linecap="round"
                    [attr.stroke-dasharray]="circleDash(goal.pct)"
                    stroke-dashoffset="0"
                    transform="rotate(-90 30 30)"/>
          </svg>
          <span class="absolute text-[11px] font-semibold text-white">{{ goal.pct }}%</span>
        </div>

        <!-- Name + deadline -->
        <div class="flex flex-col gap-1 flex-1 min-w-0">
          <p class="text-[16px] font-semibold text-white truncate">{{ goal.name }}</p>
          <p class="text-[12px] font-medium text-[#b1b1b1]">{{ goal.deadline }}</p>
        </div>

        <!-- Saved up / Goal -->
        <div class="flex gap-6 shrink-0">
          <div class="flex flex-col gap-1">
            <p class="text-[12px] font-medium text-[#b1b1b1]">Saved up</p>
            <p class="text-[18px] font-semibold text-white">{{ fmt(goal.savedUp) }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <p class="text-[12px] font-medium text-[#b1b1b1]">Goal</p>
            <p class="text-[18px] font-semibold text-white">{{ fmt(goal.goal) }}</p>
          </div>
        </div>
      </div>
    }
  </div>
</div>
```

- [ ] **5.2 Verificar no browser**

3 goals aparecem com círculos de progresso SVG coloridos (amarelo 30%, verde 90%, roxo 77%), nomes, deadlines e valores.

---

## Task 6: COL 2 BOTTOM RIGHT — Your Spendings (donut)

Substituir `<div class="bg-[#2e3137] rounded-3xl w-[399px] shrink-0"><!-- spendings --></div>`.

- [ ] **6.1 Substituir o placeholder por Your Spendings**

```html
<!-- Your Spendings -->
<div class="bg-[#2e3137] rounded-3xl w-[399px] shrink-0 px-4 py-6 flex flex-col justify-between">

  <!-- Header -->
  <div class="flex items-center justify-between shrink-0">
    <h3 class="text-[18px] font-semibold text-white">Your spendings</h3>
    <button class="flex items-center gap-2 h-9 px-4 rounded-full border border-white/11 text-white text-sm">
      Month
      <span class="material-icons text-[14px] rotate-90">arrow_forward_ios</span>
    </button>
  </div>

  <!-- Donut -->
  <div class="flex items-center justify-center">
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
  <div class="flex items-center justify-center gap-4">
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
```

- [ ] **6.2 Verificar no browser**

Donut com 3 segmentos (amarelo/cinza-escuro/cinza), legenda na base.

---

## Task 7: COL 3 — Your Cards

Substituir `<div class="bg-[#2e3137] rounded-3xl flex-1"><!-- cards --></div>`.

- [ ] **7.1 Substituir o placeholder por Your Cards**

```html
<!-- Your Cards -->
<div class="bg-[#2e3137] rounded-3xl px-4 pt-6 pb-4 flex flex-col gap-4 overflow-hidden" style="flex: 0 0 auto; height: 300px;">

  <!-- Header -->
  <div class="flex items-center justify-between shrink-0">
    <h3 class="text-[22px] font-semibold text-white">Your cards</h3>
    <button class="w-8 h-8 rounded-full bg-[#fff27a] flex items-center justify-center hover:opacity-90">
      <span class="material-icons text-[#1e1e21] text-[16px]">add</span>
    </button>
  </div>

  <!-- Credit card -->
  <div class="relative flex-1 flex items-center justify-center">

    <!-- Ghost left -->
    <div class="absolute left-[-80px] w-[252px] h-[168px] bg-[#2e323a] rounded-[15px] opacity-60 shadow-lg"></div>

    <!-- Main card -->
    <div class="relative w-[301px] h-[200px] rounded-[18px] overflow-hidden bg-[#8b85c1] z-10 shadow-xl">
      <!-- Overlay bottom -->
      <div class="absolute bottom-0 left-0 right-0 h-14 bg-black/25"></div>

      <!-- Card number -->
      <div class="absolute top-[73px] left-4 right-4">
        <p class="text-white text-[18px] font-extrabold tracking-[2px]">1253  5432  3521  3090</p>
        <p class="text-white text-xs font-medium tracking-wider mt-1 opacity-80">National WBank</p>
      </div>

      <!-- Expiry -->
      <div class="absolute bottom-4 left-4 flex items-center gap-1">
        <span class="text-white text-xs opacity-80">Exp</span>
        <span class="text-white text-xs font-extrabold">09/24</span>
      </div>

      <!-- Mastercard logo (CSS) -->
      <div class="absolute bottom-3 right-4 flex">
        <div class="w-8 h-8 rounded-full bg-[#eb001b] opacity-90"></div>
        <div class="w-8 h-8 rounded-full bg-[#f79e1b] opacity-90 -ml-4"></div>
      </div>
    </div>

    <!-- Ghost right -->
    <div class="absolute right-[-80px] w-[252px] h-[168px] bg-[#2e323a] rounded-[15px] opacity-60 shadow-lg"></div>
  </div>
</div>
```

- [ ] **7.2 Verificar no browser**

Seção "Your cards" com card roxo central (número, expiry, mastercard logo), botão "+" amarelo no header.

---

## Task 8: COL 3 — Recent Transactions

Adicionar após o Your Cards, antes do Daily Limit.

- [ ] **8.1 Adicionar a seção Recent Transactions na COL 3**

```html
<!-- Recent Transactions -->
<div class="bg-[#2e3137] rounded-3xl px-4 py-6 flex flex-col gap-4 flex-1 min-h-0">

  <!-- Header -->
  <div class="flex items-center justify-between shrink-0">
    <h3 class="text-[18px] font-semibold text-white">Recent transaction</h3>
    <button class="w-8 h-8 rounded-full border border-white/11 flex items-center justify-center hover:bg-white/5">
      <span class="material-icons text-white/60 text-[14px]">arrow_forward_ios</span>
    </button>
  </div>

  <!-- Transaction list -->
  <div class="flex flex-col gap-0 flex-1 min-h-0 overflow-y-auto">
    @if (recentTx().length === 0) {
      <p class="text-white/30 text-sm text-center pt-6">Nenhuma transação ainda</p>
    }
    @for (t of recentTx(); track t.id; let last = $last) {
      <div class="flex items-center justify-between py-4" [class]="!last ? 'border-b border-white/10' : ''">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <span class="material-icons text-white text-[18px]">{{ getCategoryIcon(t.categoryId) }}</span>
          </div>
          <div>
            <p class="text-[16px] font-semibold text-white leading-tight">{{ t.description }}</p>
            <p class="text-[12px] font-medium text-[#b1b1b1] mt-0.5">{{ t.date | date:'dd MMM, h:mma' }}</p>
          </div>
        </div>
        <span class="text-[16px] font-semibold"
              [class]="t.type === 'INCOME' ? 'text-[#00b934]' : 'text-white'">
          {{ t.type === 'INCOME' ? '+' : '-' }}{{ fmt(t.amount) }}
        </span>
      </div>
    }
  </div>
</div>
```

- [ ] **8.2 Verificar no browser**

Transações reais aparecem com ícone de categoria, nome, data e valor colorido.

---

## Task 9: COL 3 — Daily Transactions Limit

Substituir `<div class="bg-[#2e3137] rounded-3xl" style="height:180px"><!-- daily limit --></div>`.

- [ ] **9.1 Substituir o placeholder pelo Daily Limit card**

```html
<!-- Daily Transactions Limit -->
<div class="relative bg-[#2e3137] rounded-3xl px-4 py-6 flex flex-col justify-between overflow-hidden shrink-0" style="height: 168px;">

  <!-- Gradient shape decoration (replica do Figma) -->
  <div class="absolute -top-20 left-12 w-[363px] h-[360px] opacity-30 pointer-events-none"
       style="background: radial-gradient(ellipse at center, #8b85c1 0%, transparent 70%); transform: rotate(-40deg);"></div>

  <!-- Title -->
  <h3 class="text-[18px] font-semibold text-white relative z-10">Daily transactions limit</h3>

  <!-- Progress + labels -->
  <div class="flex flex-col gap-3 relative z-10">
    <div class="h-2 rounded-full bg-white/15 backdrop-blur-sm overflow-hidden">
      <div class="h-full rounded-full bg-[#fff27a]"
           [style.width]="dailyPct() + '%'"></div>
    </div>
    <div class="flex justify-between text-sm font-semibold text-white/80">
      <span>${{ (dailySpent / 1000).toFixed(0) }},000 spent of ${{ (dailyLimit / 1000).toFixed(0) }},000</span>
      <span>{{ dailyPct() }}%</span>
    </div>
  </div>
</div>
```

- [ ] **9.2 Verificar no browser**

Card com gradient roxo decorativo, título, progress bar amarela em 83%, texto "$10,000 spent of $12,000 / 83%".

---

## Task 10: Ajustes finais e polish

- [ ] **10.1 Ajustar altura do dashboard para preencher a tela**

Verificar se o layout usa toda a altura disponível sem overflow. O `main` no shell usa `overflow-y-auto`, então o dashboard precisa de altura suficiente mas não deve forçar scroll desnecessário.

Alterar o wrapper do dashboard de:
```html
<div class="flex flex-col h-full gap-6">
```
Para — se houver problema com altura:
```html
<div class="flex flex-col gap-6" style="min-height: calc(100vh - 96px);">
```

- [ ] **10.2 Remover colunas placeholder vazias**

Garantir que não restam `<!-- col1 -->`, `<!-- bar chart -->`, `<!-- goals -->` etc. no template final.

- [ ] **10.3 Verificar responsividade mínima**

No browser, verificar que em 1440px de largura o layout corresponde ao Figma. Não é necessário responsividade mobile nesta fase.

- [ ] **10.4 Screenshot comparativo**

Tirar screenshot do dashboard e comparar lado a lado com o Figma:

```
Checklist visual:
[ ] Topbar: bell badge, wallet button, avatar
[ ] Sidebar: icon-only, active indicator bar branca
[ ] Header: título + subtítulo + Add widget + Date button
[ ] COL1: Total balance, 3.2% badge, Deposit/Transfer, Main/Credit, progress bar
[ ] COL2 top: Income/Outcome toggle, Year, 12 barras, barra amarela no destaque
[ ] COL2 bottom-left: 3 goals com SVG circles, saved up/goal amounts
[ ] COL2 bottom-right: Donut 3 segmentos, legenda
[ ] COL3 top: Your cards, card roxo, botão + amarelo
[ ] COL3 mid: Recent transactions com ícones, valores coloridos
[ ] COL3 bottom: Daily limit com gradient, progress 83%
```

- [ ] **10.5 Commit final**

```bash
cd /home/lucas/ProjetosPessoais/ControleFinanceiro
git add frontend/src/app/features/dashboard/dashboard.component.ts \
        frontend/src/app/core/layout/shell/shell.component.ts
git commit -m "feat: rewrite dashboard to match Figma design pixel-exactly"
```

---

## Self-review

**Cobertura do spec:**
- ✅ Topbar com wallet + badge
- ✅ Balance card (col 1)
- ✅ Bar chart Income/Outcome (col 2 top)
- ✅ Financial Goals com SVG circles (col 2 bottom left)
- ✅ Your spendings donut (col 2 bottom right)
- ✅ Your cards com card roxo (col 3 top)
- ✅ Recent transactions (col 3 mid)
- ✅ Daily limit com gradient (col 3 bottom)

**Desvios intencionais do Figma:**
- `fmt()` formata em USD ($ prefix) em vez de cifras fixas — dados reais do backend
- Dados de Goals, Cards e Daily limit são mock — backend não tem estes endpoints ainda
- Ícones Material Icons em vez de SVG icons do Figma — consistente com o resto do app

**Tipos consistentes:**
- `barSeries` retorna `ApexAxisChartSeries`
- `donutSeries` retorna `ApexNonAxisChartSeries`
- `GoalItem` interface definida no topo
- `circleDash(pct)` aceita `number`, retorna `string`
- `fmt(v)` aceita `number`, retorna `string`
