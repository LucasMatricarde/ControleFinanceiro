import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgApexchartsModule } from 'ng-apexcharts';
import {
  ApexAxisChartSeries, ApexChart, ApexXAxis, ApexYAxis,
  ApexGrid, ApexTooltip, ApexFill, ApexDataLabels, ApexPlotOptions
} from 'ng-apexcharts';
import { ForecastService } from '../../core/services/forecast.service';
import { CategoryService } from '../../core/services/category.service';
import { BudgetCategory, ProjectionMonth } from '../../core/models/forecast.model';
import { Category } from '../../core/models/category.model';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

@Component({
  selector: 'app-forecasts',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgApexchartsModule, CurrencyPipe],
  styles: [`:host { display: block; height: 100%; }`],
  template: `
    <div class="flex flex-col gap-6" style="height: calc(100vh - 96px);">

      <!-- Header -->
      <div class="shrink-0">
        <h1 class="text-[26px] font-semibold text-white leading-tight">Previsões</h1>
        <p class="text-[16px] font-medium text-[#b1b1b1] mt-1">Projeção de saldo e orçamentos por categoria</p>
      </div>

      <!-- Body: split view -->
      <div class="flex gap-6 flex-1 min-h-0">

        <!-- ═══ COL LEFT: Projection chart ═══ -->
        <div class="flex flex-col flex-1 min-w-0 bg-[#2e3137] rounded-3xl px-6 py-6 gap-5">

          <!-- Current balance -->
          <div class="flex items-center justify-between shrink-0">
            <div>
              <p class="text-sm font-medium text-white/60">Saldo atual</p>
              <p class="text-3xl font-semibold text-white mt-1">
                {{ (projection()?.currentBalance ?? 0) | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
            <div class="flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 text-white/50 text-sm">
              <span class="material-icons text-[16px]">schedule</span>
              Próximos 6 meses
            </div>
          </div>

          <!-- Chart -->
          <div class="flex-1 min-h-0">
            @if (projection()) {
              <apx-chart
                [series]="chartSeries()"
                [chart]="chartOptions"
                [xaxis]="chartXAxis()"
                [yaxis]="chartYAxis"
                [grid]="chartGrid"
                [fill]="chartFill"
                [tooltip]="chartTooltip"
                [dataLabels]="chartDataLabels"
                [plotOptions]="chartPlotOptions">
              </apx-chart>
            } @else {
              <div class="flex items-center justify-center h-full text-white/30 text-sm">
                Carregando projeção...
              </div>
            }
          </div>

          <!-- Legend -->
          <div class="flex items-center gap-6 shrink-0 text-xs text-white/50">
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-sm bg-[#8b85c1]"></span> Saldo projetado
            </div>
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-sm bg-[#00b934]/40"></span> Receitas recorrentes
            </div>
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-sm bg-[#fb5d5d]/40"></span> Despesas recorrentes
            </div>
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-sm bg-[#fff27a]/40"></span> Faturas de cartão
            </div>
          </div>
        </div>

        <!-- ═══ COL RIGHT: Budgets ═══ -->
        <div class="w-[380px] shrink-0 flex flex-col bg-[#2e3137] rounded-3xl overflow-hidden">

          <!-- Header -->
          <div class="flex items-center justify-between px-6 py-5 shrink-0">
            <div>
              <p class="text-base font-semibold text-white">Orçamentos</p>
              <p class="text-xs text-white/40 mt-0.5">Limite de gasto por categoria</p>
            </div>
            <button (click)="openDialog()"
                    class="w-9 h-9 rounded-xl bg-[#fff27a]/10 flex items-center justify-center
                           hover:bg-[#fff27a]/20 transition-colors group">
              <span class="material-icons text-[18px] text-[#fff27a]">add</span>
            </button>
          </div>

          <div class="h-px bg-white/8 mx-6 shrink-0"></div>

          <!-- Budget list -->
          <div class="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-3">

            @if (budgets().length === 0) {
              <div class="flex flex-col items-center justify-center h-full gap-3 text-center">
                <span class="material-icons text-[40px] text-white/15">account_balance_wallet</span>
                <p class="text-white/40 text-sm">Nenhum orçamento definido</p>
                <button (click)="openDialog()"
                        class="text-[#fff27a] text-xs font-medium hover:opacity-80 transition-opacity">
                  Adicionar orçamento
                </button>
              </div>
            }

            @for (b of budgets(); track b.categoryId) {
              @let pct = budgetPct(b);
              @let barColor = pct >= 90 ? '#fb5d5d' : pct >= 70 ? '#f97316' : '#00b934';

              <div class="flex flex-col gap-2 bg-[#1e1e21] rounded-2xl px-4 py-4 group relative">

                <div class="flex items-center justify-between">
                  <p class="text-sm font-semibold text-white">{{ b.categoryName }}</p>
                  <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button (click)="openDialog(b)"
                            class="w-7 h-7 rounded-lg flex items-center justify-center
                                   hover:bg-white/10 transition-colors">
                      <span class="material-icons text-[15px] text-white/50">edit</span>
                    </button>
                    <button (click)="deleteBudget(b.categoryId)"
                            class="w-7 h-7 rounded-lg flex items-center justify-center
                                   hover:bg-white/10 transition-colors">
                      <span class="material-icons text-[15px] text-[#fb5d5d]/60">delete</span>
                    </button>
                  </div>
                </div>

                <!-- Progress bar -->
                <div class="h-1.5 rounded-full bg-white/8 overflow-hidden">
                  <div class="h-full rounded-full transition-all duration-700"
                       [style.width]="pct + '%'"
                       [style.background]="barColor">
                  </div>
                </div>

                <div class="flex justify-between text-[11px] text-white/40">
                  <span>{{ b.spentAmount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }} gasto</span>
                  <span [style.color]="barColor">{{ pct | number:'1.0-0' }}%</span>
                  <span>{{ b.limitAmount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }} limite</span>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ Dialog ═══ -->
    @if (dialogOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center"
           (click)="closeDialog()">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>

        <div class="relative bg-[#2e3137] rounded-3xl p-6 w-[420px] flex flex-col gap-5 shadow-2xl"
             (click)="$event.stopPropagation()">

          <!-- Dialog header -->
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-white">
              {{ editingBudget() ? 'Editar orçamento' : 'Novo orçamento' }}
            </h2>
            <button (click)="closeDialog()"
                    class="w-8 h-8 rounded-xl flex items-center justify-center
                           hover:bg-white/10 transition-colors">
              <span class="material-icons text-[18px] text-white/50">close</span>
            </button>
          </div>

          <form [formGroup]="budgetForm" (ngSubmit)="saveBudget()" class="flex flex-col gap-4">

            <!-- Category select -->
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Categoria</label>
              @if (editingBudget()) {
                <div class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3
                            text-white text-sm opacity-60 cursor-not-allowed">
                  {{ editingBudget()!.categoryName }}
                </div>
              } @else {
                <select formControlName="categoryId"
                        class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3
                               text-white text-sm outline-none focus:border-[#fff27a]/50
                               transition-colors appearance-none cursor-pointer">
                  <option value="" disabled>Selecione uma categoria de despesa</option>
                  @for (cat of expenseCategories(); track cat.id) {
                    <option [value]="cat.id">{{ cat.name }}</option>
                  }
                </select>
              }
            </div>

            <!-- Limit amount -->
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Limite mensal</label>
              <div class="relative">
                <span class="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 text-sm">R$</span>
                <input formControlName="limitAmount"
                       type="number" min="0.01" step="0.01"
                       placeholder="0,00"
                       class="w-full bg-[#1e1e21] border border-white/10 rounded-xl pl-10 pr-4 py-3
                              text-white text-sm placeholder-white/25 outline-none
                              focus:border-[#fff27a]/50 transition-colors" />
              </div>
              @if (budgetForm.get('limitAmount')?.touched && budgetForm.get('limitAmount')?.invalid) {
                <p class="text-[#fb5d5d] text-xs">Valor deve ser maior que zero</p>
              }
            </div>

            <!-- Actions -->
            <div class="flex gap-3 pt-1">
              <button type="button" (click)="closeDialog()"
                      class="flex-1 h-11 rounded-full border border-white/15 text-white/70
                             text-sm hover:bg-white/5 transition-colors">
                Cancelar
              </button>
              <button type="submit"
                      [disabled]="budgetForm.invalid || saving()"
                      class="flex-1 h-11 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm
                             font-semibold hover:opacity-90 transition-opacity
                             disabled:opacity-40 disabled:cursor-not-allowed">
                {{ saving() ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class ForecastsComponent implements OnInit {
  private forecastService = inject(ForecastService);
  private categoryService = inject(CategoryService);
  private fb = inject(FormBuilder);

  projection = signal<{ currentBalance: number; months: ProjectionMonth[] } | null>(null);
  budgets = signal<BudgetCategory[]>([]);
  categories = signal<Category[]>([]);
  dialogOpen = signal(false);
  editingBudget = signal<BudgetCategory | null>(null);
  saving = signal(false);

  expenseCategories = computed(() =>
    this.categories().filter(c => c.type === 'EXPENSE')
  );

  budgetForm = this.fb.group({
    categoryId: ['', Validators.required],
    limitAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
  });

  // ── Chart config ──

  chartSeries = computed<ApexAxisChartSeries>(() => {
    const months = this.projection()?.months ?? [];
    return [
      {
        name: 'Saldo projetado',
        data: months.map(m => m.projectedBalance),
      },
      {
        name: 'Receitas recorrentes',
        data: months.map(m => m.recurringIncome),
      },
      {
        name: 'Despesas recorrentes',
        data: months.map(m => m.recurringExpense),
      },
      {
        name: 'Faturas de cartão',
        data: months.map(m => m.cardBills),
      },
    ];
  });

  chartXAxis = computed<ApexXAxis>(() => ({
    categories: (this.projection()?.months ?? []).map(m => `${MONTH_NAMES[m.month - 1]}/${m.year}`),
    labels: { style: { colors: '#9ca3af', fontSize: '12px' } },
    axisBorder: { show: false },
    axisTicks: { show: false },
  }));

  chartOptions: ApexChart = {
    type: 'bar',
    height: '100%',
    toolbar: { show: false },
    background: 'transparent',
    fontFamily: 'inherit',
    animations: { enabled: true, speed: 600 },
  };

  chartYAxis: ApexYAxis = {
    labels: {
      style: { colors: '#9ca3af', fontSize: '12px' },
      formatter: (v: number) => {
        if (Math.abs(v) >= 1000) return `R$ ${(v / 1000).toFixed(1)}k`;
        return `R$ ${v.toFixed(0)}`;
      },
    },
  };

  chartGrid: ApexGrid = {
    borderColor: 'rgba(255,255,255,0.06)',
    strokeDashArray: 4,
    xaxis: { lines: { show: false } },
  };

  chartFill: ApexFill = { opacity: 1 };

  chartTooltip: ApexTooltip = {
    theme: 'dark',
    y: { formatter: (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}` },
  };

  chartDataLabels: ApexDataLabels = { enabled: false };

  chartPlotOptions: ApexPlotOptions = {
    bar: {
      columnWidth: '60%',
      borderRadius: 4,
      colors: {
        ranges: [
          { from: -Infinity, to: 0, color: '#fb5d5d' },
          { from: 0, to: Infinity, color: '#8b85c1' },
        ],
      },
    },
  };

  ngOnInit() {
    this.loadAll();
  }

  private loadAll() {
    this.forecastService.getProjection().subscribe(p => this.projection.set(p));
    this.forecastService.getBudgets().subscribe(b => this.budgets.set(b));
    this.categoryService.getAll().subscribe(c => this.categories.set(c));
  }

  budgetPct(b: BudgetCategory): number {
    if (b.limitAmount <= 0) return 0;
    return Math.min(100, (b.spentAmount / b.limitAmount) * 100);
  }

  openDialog(budget?: BudgetCategory) {
    this.editingBudget.set(budget ?? null);
    if (budget) {
      this.budgetForm.setValue({ categoryId: budget.categoryId, limitAmount: budget.limitAmount });
    } else {
      this.budgetForm.reset({ categoryId: '', limitAmount: null });
    }
    this.dialogOpen.set(true);
  }

  closeDialog() {
    this.dialogOpen.set(false);
    this.editingBudget.set(null);
  }

  saveBudget() {
    if (this.budgetForm.invalid) return;
    this.saving.set(true);

    const { categoryId, limitAmount } = this.budgetForm.value;
    this.forecastService.saveBudget({
      categoryId: categoryId!,
      limitAmount: limitAmount!,
    }).subscribe({
      next: () => {
        this.forecastService.getBudgets().subscribe(b => this.budgets.set(b));
        this.closeDialog();
        this.saving.set(false);
      },
      error: () => this.saving.set(false),
    });
  }

  deleteBudget(categoryId: string) {
    this.forecastService.deleteBudget(categoryId).subscribe(() => {
      this.budgets.update(list => list.filter(b => b.categoryId !== categoryId));
    });
  }
}
