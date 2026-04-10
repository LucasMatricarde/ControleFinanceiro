import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { AuthResponse } from './models/auth-response.model';
import { UserProfile } from './models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:8080/api';
  private readonly tokenKey = 'access_token';

  private _currentUser = signal<UserProfile | null>(null);
  private _accessToken = signal<string | null>(null);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._accessToken() !== null);

  constructor(private http: HttpClient, private router: Router) {
    const token = sessionStorage.getItem(this.tokenKey);
    if (token) {
      this._accessToken.set(token);
    }
  }

  register(name: string, email: string, password: string) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, { name, email, password })
      .pipe(tap(response => this.handleAuth(response)));
  }

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, { email, password })
      .pipe(tap(response => this.handleAuth(response)));
  }

  logout() {
    sessionStorage.removeItem(this.tokenKey);
    this._accessToken.set(null);
    this._currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this._accessToken();
  }

  private handleAuth(response: AuthResponse) {
    sessionStorage.setItem(this.tokenKey, response.accessToken);
    this._accessToken.set(response.accessToken);
    this._currentUser.set(response.user);
  }
}
