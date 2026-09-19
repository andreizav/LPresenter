import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { JwtAuthService } from '../services/auth/jwt-auth.service';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let routerSpy: jasmine.SpyObj<Router>;
  let jwtAuthSpy: jasmine.SpyObj<JwtAuthService>;

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    jwtAuthSpy = jasmine.createSpyObj('JwtAuthService', ['isLoggedIn']);

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: Router, useValue: routerSpy },
        { provide: JwtAuthService, useValue: jwtAuthSpy }
      ]
    });

    guard = TestBed.inject(AuthGuard);
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow activation when user is logged in', () => {
    jwtAuthSpy.isLoggedIn.and.returnValue(true);
    const mockRoute = {} as ActivatedRouteSnapshot;
    const mockState = { url: '/dashboard/analytics' } as RouterStateSnapshot;

    const result = guard.canActivate(mockRoute, mockState);

    expect(result).toBe(true);
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should prevent activation and redirect to signin when user is not logged in', () => {
    jwtAuthSpy.isLoggedIn.and.returnValue(false);
    const mockRoute = {} as ActivatedRouteSnapshot;
    const mockState = { url: '/dashboard/analytics' } as RouterStateSnapshot;

    const result = guard.canActivate(mockRoute, mockState);

    expect(result).toBe(false);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/sessions/signin'], {
      queryParams: { return: '/dashboard/analytics' }
    });
  });
});
