import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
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
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="space-y-6 max-w-3xl">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Categorias</h1>
        <p class="text-slate-500 text-sm mt-1">Gerencie suas categorias de receitas e despesas</p>
      </div>

      <!-- Formulário de criação -->
      <div class="bg-white rounded-2xl p-6 shadow-sm">
        <h2 class="text-base font-semibold text-slate-700 mb-4">Nova Categoria</h2>
        <form [formGroup]="form" (ngSubmit)="create()" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <mat-form-field appearance="outline">
              <mat-label>Nome</mat-label>
              <input matInput formControlName="name" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Tipo</mat-label>
              <mat-select formControlName="type">
                <mat-option value="EXPENSE">Despesa</mat-option>
                <mat-option value="INCOME">Receita</mat-option>
              </mat-select>
            </mat-form-field>
          </div>

          <div>
            <p class="text-sm text-slate-600 mb-2">Cor</p>
            <div class="flex gap-2 flex-wrap">
              @for (color of presetColors; track color) {
                <button type="button"
                        class="w-8 h-8 rounded-full border-2 transition-all"
                        [style.background]="color"
                        [class]="selectedColor() === color ? 'border-slate-800 scale-110' : 'border-transparent'"
                        (click)="selectColor(color)">
                </button>
              }
            </div>
          </div>

          <div>
            <p class="text-sm text-slate-600 mb-2">Ícone</p>
            <div class="flex gap-2 flex-wrap">
              @for (icon of presetIcons; track icon) {
                <button type="button"
                        class="w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-all"
                        [class]="selectedIcon() === icon
                          ? 'border-primary-500 bg-primary-50 text-primary-600'
                          : 'border-slate-200 text-slate-400 hover:border-slate-300'"
                        (click)="selectIcon(icon)">
                  <mat-icon class="text-base">{{ icon }}</mat-icon>
                </button>
              }
            </div>
          </div>

          @if (errorMessage()) {
            <p class="text-red-500 text-sm">{{ errorMessage() }}</p>
          }

          <button mat-flat-button color="primary" type="submit"
                  [disabled]="form.invalid || saving()">
            <mat-icon>add</mat-icon>
            Adicionar Categoria
          </button>
        </form>
      </div>

      <!-- Lista de categorias -->
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100">
          <h2 class="text-base font-semibold text-slate-700">Minhas Categorias</h2>
        </div>
        @for (cat of categories(); track cat.id) {
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-50 hover:bg-slate-50">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center"
                   [style.background]="cat.color + '20'">
                <mat-icon [style.color]="cat.color" class="text-base">{{ cat.icon }}</mat-icon>
              </div>
              <div>
                <p class="font-medium text-slate-800">{{ cat.name }}</p>
                <p class="text-xs text-slate-400">{{ cat.type === 'INCOME' ? 'Receita' : 'Despesa' }}</p>
              </div>
            </div>
            <button mat-icon-button (click)="delete(cat)">
              <mat-icon class="text-slate-400">delete</mat-icon>
            </button>
          </div>
        } @empty {
          <div class="p-12 text-center text-slate-400">
            <mat-icon class="text-5xl mb-2 opacity-30">label</mat-icon>
            <p>Nenhuma categoria criada</p>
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
