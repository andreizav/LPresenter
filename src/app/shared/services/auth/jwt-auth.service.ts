import { Injectable } from "@angular/core";
import { LocalStoreService } from "../local-store.service";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Router, ActivatedRoute } from "@angular/router";
import { map, catchError } from "rxjs/operators";
import { User } from "../../models/user.model";
import { of, BehaviorSubject, throwError, Observable } from "rxjs";
import { environment } from "environments/environment";

export interface AuthResponse {
  token: string;
  user: User;
}

@Injectable({
  providedIn: "root",
})
export class JwtAuthService {
  token: string | null = null;
  isAuthenticated: boolean = false;
  user: User | null = null;
  user$ = new BehaviorSubject<User | null>(null);
  signingIn: boolean = false;
  return: string = "/projects";
  JWT_TOKEN = "JWT_TOKEN";
  APP_USER = "Ltemplate_USER";

  readonly authUrl = `${environment.apiURL}/api/auth`;

  constructor(
    private ls: LocalStoreService,
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.route.queryParams.subscribe(params => {
      this.return = params['return'] || '/projects';
    });

    // Initialize from local storage
    const savedToken = this.getJwtToken();
    const savedUser = this.getUser();
    if (savedToken && savedUser) {
      this.setUserAndToken(savedToken, savedUser, true);
    }
  }

  public signin(email: string, password: string): Observable<AuthResponse> {
    this.signingIn = true;
    return this.http.post<AuthResponse>(`${this.authUrl}/login`, { email, password })
      .pipe(
        map((res: AuthResponse) => {
          this.setUserAndToken(res.token, res.user, true);
          this.signingIn = false;
          return res;
        }),
        catchError((error) => {
          this.signingIn = false;
          const msg = error.error?.detail || error.message || "Invalid credentials";
          return throwError(() => new Error(msg));
        })
      );
  }

  public signinWithGoogle(payload: { email: string; name?: string; avatar?: string }): Observable<AuthResponse> {
    this.signingIn = true;
    return this.http.post<AuthResponse>(`${this.authUrl}/google`, payload)
      .pipe(
        map((res: AuthResponse) => {
          this.setUserAndToken(res.token, res.user, true);
          this.signingIn = false;
          return res;
        }),
        catchError((error) => {
          this.signingIn = false;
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
          this.setUserAndToken(token, profile, true);
          this.signingIn = false;
          return profile;
        }),
        catchError(() => {
          this.signout();
          return of(null);
        })
      );
  }

  public signout(): void {
    this.setUserAndToken(null, null, false);
    this.router.navigateByUrl("sessions/signin");
  }

  public isLoggedIn(): boolean {
    return !!this.getJwtToken() && this.isAuthenticated;
  }

  public getJwtToken(): string | null {
    return this.ls.getItem(this.JWT_TOKEN);
  }

  public getUser(): User | null {
    return this.ls.getItem(this.APP_USER);
  }

  public setUserAndToken(token: string | null, user: User | null, isAuthenticated: boolean): void {
    this.isAuthenticated = isAuthenticated;
    this.token = token;
    this.user = user;
    this.user$.next(user);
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
}
