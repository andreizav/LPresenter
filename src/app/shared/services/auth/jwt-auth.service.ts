import { Injectable, inject, signal, computed } from "@angular/core";
import { LocalStoreService } from "../local-store.service";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Router, ActivatedRoute } from "@angular/router";
import { map, catchError } from "rxjs/operators";
import { User } from "../../models/user.model";
import { of, throwError, Observable } from "rxjs";
import { toObservable } from '@angular/core/rxjs-interop';
import { environment } from "environments/environment";

export interface AuthResponse {
  token: string;
  user: User;
}

@Injectable({
  providedIn: "root",
})
export class JwtAuthService {
  private ls = inject(LocalStoreService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // Constants
  readonly authUrl = `${environment.apiURL}/api/auth`;
  readonly JWT_TOKEN = "JWT_TOKEN";
  readonly APP_USER = "Ltemplate_USER";

  // Signals-first state management
  private tokenSignal = signal<string | null>(null);
  public userSignal = signal<User | null>(null);
  public signingIn = signal<boolean>(false);
  
  // Computed values
  public isAuthenticated = computed(() => !!this.tokenSignal());
  
  // Maintain backward compatibility for components not yet refactored to signals
  public user$ = toObservable(this.userSignal);
  
  // Legacy getters/setters (avoid using in new code, prefer signals)
  get token() { return this.tokenSignal(); }
  get user() { return this.userSignal(); }

  returnUrl: string = "/projects";

  constructor() {
    this.route.queryParams.subscribe(params => {
      this.returnUrl = params['return'] || '/projects';
    });

    // Initialize from local storage
    const savedToken = this.getJwtToken();
    const savedUser = this.getUser();
    if (savedToken && savedUser) {
      this.setUserAndToken(savedToken, savedUser);
    }
  }

  public signin(email: string, password: string): Observable<AuthResponse> {
    this.signingIn.set(true);
    return this.http.post<AuthResponse>(`${this.authUrl}/login`, { email, password })
      .pipe(
        map((res: AuthResponse) => {
          this.setUserAndToken(res.token, res.user);
          this.signingIn.set(false);
          return res;
        }),
        catchError((error) => {
          this.signingIn.set(false);
          const msg = error.error?.detail || error.message || "Invalid credentials";
          return throwError(() => new Error(msg));
        })
      );
  }

  public signup(payload: { email: string; password: string; displayName?: string }): Observable<AuthResponse> {
    this.signingIn.set(true);
    return this.http.post<AuthResponse>(`${this.authUrl}/register`, payload)
      .pipe(
        map((res: AuthResponse) => {
          this.setUserAndToken(res.token, res.user);
          this.signingIn.set(false);
          return res;
        }),
        catchError((error) => {
          this.signingIn.set(false);
          const msg = error.error?.detail || error.message || "Registration failed";
          return throwError(() => new Error(msg));
        })
      );
  }

  public signinWithGoogle(payload: { email: string; name?: string; avatar?: string }): Observable<AuthResponse> {
    this.signingIn.set(true);
    return this.http.post<AuthResponse>(`${this.authUrl}/google`, payload)
      .pipe(
        map((res: AuthResponse) => {
          this.setUserAndToken(res.token, res.user);
          this.signingIn.set(false);
          return res;
        }),
        catchError((error) => {
          this.signingIn.set(false);
          const msg = error.error?.detail || error.message || "Google sign-in failed";
          return throwError(() => new Error(msg));
        })
      );
  }

  public checkTokenIsValid(): Observable<User | null> {
    const token = this.getJwtToken();
    if (!token) {
      this.signout();
      return of(null);
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.get<User>(`${this.authUrl}/me`, { headers })
      .pipe(
        map((profile: User) => {
          this.setUserAndToken(token, profile);
          return profile;
        }),
        catchError(() => {
          this.signout();
          return of(null);
        })
      );
  }

  public signout(): void {
    this.setUserAndToken(null, null);
    this.router.navigateByUrl("sessions/signin");
  }

  public isLoggedIn(): boolean {
    return !!this.getJwtToken() && this.isAuthenticated();
  }

  public getJwtToken(): string | null {
    return this.ls.getItem(this.JWT_TOKEN);
  }

  public getUser(): User | null {
    return this.ls.getItem(this.APP_USER);
  }

  private setUserAndToken(token: string | null, user: User | null): void {
    this.tokenSignal.set(token);
    this.userSignal.set(user);
    
    if (token) {
      this.ls.setItem(this.JWT_TOKEN, token);
    } else {
      this.ls.removeItem(this.JWT_TOKEN);
    }
    
    if (user) {
      this.ls.setItem(this.APP_USER, user);
    } else {
      this.ls.removeItem(this.APP_USER);
    }
  }

  // Alias for backward compatibility with existing components using 'return'
  get return() { return this.returnUrl; }
}
