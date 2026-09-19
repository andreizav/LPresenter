import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserRoleGuard } from './user-role.guard';
import { JwtAuthService } from '../services/auth/jwt-auth.service';

describe('UserRoleGuard', () => {
  let guard: UserRoleGuard;
  let routerSpy: jasmine.SpyObj<Router>;
  let jwtAuthSpy: jasmine.SpyObj<JwtAuthService>;
  let snackBarSpy: jasmine.SpyObj<MatSnackBar>;

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    jwtAuthSpy = jasmine.createSpyObj('JwtAuthService', ['getUser']);
    snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);

    TestBed.configureTestingModule({
      providers: [
        UserRoleGuard,
        { provide: Router, useValue: routerSpy },
        { provide: JwtAuthService, useValue: jwtAuthSpy },
        { provide: MatSnackBar, useValue: snackBarSpy }
      ]
    });

    guard = TestBed.inject(UserRoleGuard);
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow access when user role matches allowed roles in route data', () => {
    jwtAuthSpy.getUser.and.returnValue({ role: 'SA', displayName: 'Watson Joyce' } as any);
    const mockRoute = {
      data: { roles: ['SA', 'ADMIN'] }
    } as unknown as ActivatedRouteSnapshot;
    const mockState = {} as RouterStateSnapshot;

    const result = guard.canActivate(mockRoute, mockState);

    expect(result).toBe(true);
    expect(snackBarSpy.open).not.toHaveBeenCalled();
  });

  it('should block access and display snackbar when user role does not match allowed roles', () => {
    jwtAuthSpy.getUser.and.returnValue({ role: 'GUEST', displayName: 'Guest User' } as any);
    const mockRoute = {
      data: { roles: ['SA', 'ADMIN'] }
    } as unknown as ActivatedRouteSnapshot;
    const mockState = {} as RouterStateSnapshot;

    const result = guard.canActivate(mockRoute, mockState);

    expect(result).toBe(false);
    expect(snackBarSpy.open).toHaveBeenCalledWith('You do not have access to this page!', 'OK');
  });

  it('should block access and display snackbar when user is not logged in', () => {
    jwtAuthSpy.getUser.and.returnValue(null as any);
    const mockRoute = {
      data: { roles: ['SA'] }
    } as unknown as ActivatedRouteSnapshot;
    const mockState = {} as RouterStateSnapshot;

    const result = guard.canActivate(mockRoute, mockState);

    expect(result).toBe(false);
    expect(snackBarSpy.open).toHaveBeenCalledWith('You do not have access to this page!', 'OK');
  });
});
