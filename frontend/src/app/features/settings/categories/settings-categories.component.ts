import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryService } from '../../../core/services/category.service';
import { Category } from '../../../core/models/category.model';

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#ec4899', '#64748b', '#10b981',
];

const PRESET_ICONS = [
  'restaurant', 'directions_car', 'home', 'shopping_cart',
  'health_and_safety', 'school', 'flight', 'sports_esports',
  'payments', 'work', 'savings', 'credit_card',
];

@Component({
  selector: 'app-settings-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="flex flex-col gap-5 max-w-2xl">

      <!-- Título -->
      <div>
        <h1 class="text-2xl font-bold text-white">Categorias</h1>
        <p class="text-sm text-white/50 mt-1">Gerencie suas categorias de receitas e despesas</p>
      </div>

      <!-- Formulário de criação -->
      <div class="bg-[#2e3137] rounded-2xl p-6 flex flex-col gap-5">
        <h2 class="text-sm font-bold text-white/70 uppercase tracking-wider">Nova Categoria</h2>

        <form [formGroup]="form" (ngSubmit)="create()" class="flex flex-col gap-4">

          <!-- Nome + Tipo -->
          <div class="grid grid-cols-2 gap-3">
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Nome</label>
              <input formControlName="name" type="text"
                     placeholder="Ex: Alimentação"
                     class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 outline-none focus:border-[#fff27a]/50 transition-colors" />
              @if (form.get('name')?.touched && form.get('name')?.hasError('required')) {
                <p class="text-[#fb5d5d] text-xs">Nome obrigatório</p>
              }
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Tipo</label>
              <div class="flex gap-2 h-[50px]">
                <button type="button"
                        class="flex-1 rounded-xl border-2 transition-all font-semibold text-xs"
                        [class]="form.get('type')?.value === 'EXPENSE'
                          ? 'border-[#fb5d5d] bg-[#fb5d5d]/10 text-[#fb5d5d]'
                          : 'border-white/10 text-white/40 hover:border-white/20'"
                        (click)="form.get('type')?.setValue('EXPENSE')">
                  Despesa
                </button>
                <button type="button"
                        class="flex-1 rounded-xl border-2 transition-all font-semibold text-xs"
                        [class]="form.get('type')?.value === 'INCOME'
                          ? 'border-[#00b934] bg-[#00b934]/10 text-[#00b934]'
                          : 'border-white/10 text-white/40 hover:border-white/20'"
                        (click)="form.get('type')?.setValue('INCOME')">
                  Receita
                </button>
              </div>
            </div>
          </div>

          <!-- Cor -->
          <div class="flex flex-col gap-2">
            <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Cor</label>
            <div class="flex gap-2 flex-wrap">
              @for (color of presetColors; track color) {
                <button type="button"
                        class="w-8 h-8 rounded-full border-2 transition-all hover:scale-110"
                        [style.background]="color"
                        [class]="selectedColor() === color ? 'border-white scale-110' : 'border-transparent'"
                        (click)="selectColor(color)">
                </button>
              }
            </div>
          </div>

          <!-- Ícone -->
          <div class="flex flex-col gap-2">
            <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Ícone</label>
            <div class="flex gap-2 flex-wrap">
              @for (icon of presetIcons; track icon) {
                <button type="button"
                        class="w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all"
                        [class]="selectedIcon() === icon
                          ? 'border-[#fff27a] bg-[#fff27a]/10 text-[#fff27a]'
                          : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'"
                        (click)="selectIcon(icon)">
                  <span class="material-icons text-[18px]">{{ icon }}</span>
                </button>
              }
            </div>
          </div>

          @if (errorMessage()) {
            <div class="bg-[#fb5d5d]/10 border border-[#fb5d5d]/30 rounded-xl px-4 py-3 text-[#fb5d5d] text-sm">
              {{ errorMessage() }}
            </div>
          }

          <button type="submit"
                  [disabled]="form.invalid || saving()"
                  class="self-start h-10 px-5 rounded-full bg-[#fff27a] text-[#1e1e21] text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-40">
            <span class="material-icons text-[16px]">add</span>
            {{ saving() ? 'Salvando...' : 'Adicionar Categoria' }}
          </button>
        </form>
      </div>

      <!-- Lista de categorias -->
      <div class="bg-[#2e3137] rounded-2xl overflow-hidden">
        <div class="px-5 py-4 border-b border-white/10">
          <h2 class="text-sm font-bold text-white/70 uppercase tracking-wider">Minhas Categorias</h2>
        </div>

        @if (categories().length === 0) {
          <div class="p-12 text-center text-white/30 flex flex-col items-center gap-3">
            <span class="material-icons text-5xl opacity-20">label</span>
            <p>Nenhuma categoria criada</p>
          </div>
        }

        @for (cat of categories(); track cat.id; let last = $last) {
          <div class="flex items-center justify-between px-5 py-4 hover:bg-white/3 transition-colors"
               [class]="!last ? 'border-b border-white/5' : ''">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                   [style.background]="cat.color + '25'">
                <span class="material-icons text-[18px]" [style.color]="cat.color">{{ cat.icon }}</span>
              </div>
              <div>
                <p class="font-semibold text-white text-sm">{{ cat.name }}</p>
                <p class="text-xs text-white/40 mt-0.5">{{ cat.type === 'INCOME' ? 'Receita' : 'Despesa' }}</p>
              </div>
            </div>
            <button (click)="delete(cat)"
                    class="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:bg-[#fb5d5d]/10 hover:text-[#fb5d5d] transition-all">
              <span class="material-icons text-[16px]">delete</span>
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class SettingsCategoriesComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private fb = inject(FormBuilder);

  categories = signal<Category[]>([]);
  saving = signal(false);
  errorMessage = signal('');
  selectedColor = signal(PRESET_COLORS[0]);
  selectedIcon = signal(PRESET_ICONS[0]);

  presetColors = PRESET_COLORS;
  presetIcons = PRESET_ICONS;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['EXPENSE', Validators.required],
  });

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });
  }

  selectColor(color: string) { this.selectedColor.set(color); }
  selectIcon(icon: string)   { this.selectedIcon.set(icon); }

  create() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set('');

    this.categoryService.create({
      name: this.form.value.name!,
      type: this.form.value.type as 'INCOME' | 'EXPENSE',
      color: this.selectedColor(),
      icon: this.selectedIcon(),
    }).subscribe({
      next: () => {
        this.form.reset({ type: 'EXPENSE' });
        this.selectedColor.set(PRESET_COLORS[0]);
        this.selectedIcon.set(PRESET_ICONS[0]);
        this.loadCategories();
        this.saving.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao criar categoria');
        this.saving.set(false);
      },
    });
  }

  delete(category: Category) {
    if (!confirm(`Excluir a categoria "${category.name}"?`)) return;
    this.categoryService.delete(category.id).subscribe({ next: () => this.loadCategories() });
  }
}
