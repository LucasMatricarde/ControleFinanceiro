import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatProgressSpinnerModule],
  template: `
    <div class="min-h-screen bg-[#1e1e21] flex items-center justify-center p-4">
      <div class="w-full max-w-[400px] flex flex-col gap-8">

        <!-- Logo -->
        <div class="flex flex-col items-center gap-3">
          <div class="w-12 h-12 rounded-2xl bg-[#fff27a] flex items-center justify-center">
            <span class="material-icons text-[#1e1e21] text-2xl">attach_money</span>
          </div>
          <div class="text-center">
            <h1 class="text-2xl font-bold text-white">Crie sua conta</h1>
            <p class="text-sm text-white/50 mt-1">Comece a controlar suas finanças</p>
          </div>
        </div>

        <!-- Card -->
        <div class="bg-[#2e3137] rounded-3xl p-8 flex flex-col gap-5">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4">

            <!-- Nome -->
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Nome completo</label>
              <input formControlName="name" type="text" autocomplete="name"
                     placeholder="Seu nome"
                     class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 outline-none focus:border-[#fff27a]/50 transition-colors" />
              @if (form.get('name')?.touched && form.get('name')?.hasError('required')) {
                <p class="text-[#fb5d5d] text-xs">Nome obrigatório</p>
              }
            </div>

            <!-- Email -->
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">E-mail</label>
              <input formControlName="email" type="email" autocomplete="email"
                     placeholder="seu@email.com"
                     class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 outline-none focus:border-[#fff27a]/50 transition-colors" />
              @if (form.get('email')?.touched && form.get('email')?.hasError('required')) {
                <p class="text-[#fb5d5d] text-xs">E-mail obrigatório</p>
              }
              @if (form.get('email')?.touched && form.get('email')?.hasError('email')) {
                <p class="text-[#fb5d5d] text-xs">E-mail inválido</p>
              }
            </div>

            <!-- Senha -->
            <div class="flex flex-col gap-1.5">
              <label class="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Senha</label>
              <div class="relative">
                <input formControlName="password"
                       [type]="showPassword() ? 'text' : 'password'"
                       autocomplete="new-password"
                       placeholder="Mínimo 8 caracteres"
                       class="w-full bg-[#1e1e21] border border-white/10 rounded-xl px-4 py-3 pr-11 text-white text-sm placeholder-white/25 outline-none focus:border-[#fff27a]/50 transition-colors" />
                <button type="button" (click)="showPassword.set(!showPassword())"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                  <span class="material-icons text-[18px]">{{ showPassword() ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
              @if (form.get('password')?.touched && form.get('password')?.hasError('required')) {
                <p class="text-[#fb5d5d] text-xs">Senha obrigatória</p>
              }
              @if (form.get('password')?.touched && form.get('password')?.hasError('minlength')) {
                <p class="text-[#fb5d5d] text-xs">Mínimo 8 caracteres</p>
              }
            </div>

            <!-- Erro global -->
            @if (errorMessage()) {
              <div class="bg-[#fb5d5d]/10 border border-[#fb5d5d]/30 rounded-xl px-4 py-3 text-[#fb5d5d] text-sm">
                {{ errorMessage() }}
              </div>
            }

            <!-- Submit -->
            <button type="submit"
                    [disabled]="form.invalid || loading()"
                    class="w-full h-12 rounded-xl bg-[#fff27a] text-[#1e1e21] font-bold text-sm hover:opacity-90 active:opacity-80 transition-opacity disabled:opacity-40 flex items-center justify-center mt-1">
              @if (loading()) {
                <mat-spinner diameter="22" />
              } @else {
                Criar conta
              }
            </button>
          </form>

          <p class="text-center text-white/40 text-sm">
            Já tem conta?
            <a routerLink="/auth/login" class="text-[#fff27a] hover:opacity-80 font-semibold transition-opacity">
              Entrar
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  loading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  onSubmit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    const { name, email, password } = this.form.value;
    this.authService.register(name!, email!, password!).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao criar conta');
        this.loading.set(false);
      },
    });
  }
}
