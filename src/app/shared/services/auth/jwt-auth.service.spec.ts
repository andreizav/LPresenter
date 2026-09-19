import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { JwtAuthService } from './jwt-auth.service';
import { LocalStoreService } from '../local-store.service';
import { User } from '../../models/user.model';

describe('JwtAuthService', () => {
  let service: JwtAuthService;
  let localStoreSpy: jasmine.SpyObj<LocalStoreService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    localStoreSpy = jasmine.createSpyObj('LocalStoreService', ['getItem', 'setItem']);
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        JwtAuthService,
        { provide: LocalStoreService, useValue: localStoreSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: { queryParams: of({ return: '/dashboard/analytics' }) }
        }
      ]
    });

    service = TestBed.inject(JwtAuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return false for isLoggedIn when token does not exist', () => {
    localStoreSpy.getItem.and.returnValue(null);
    expect(service.isLoggedIn()).toBe(false);
  });

  it('should return true for isLoggedIn when token exists', () => {
    localStoreSpy.getItem.and.returnValue('sample-valid-jwt-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it('should set user and token and update user$ observable', () => {
    const mockUser: User = { id: '123', displayName: 'Watson', role: 'SA' };
    const mockToken = 'jwt-token-abc';

    service.setUserAndToken(mockToken, mockUser, true);

    expect(service.isAuthenticated).toBe(true);
    expect(service.token).toBe(mockToken);
    expect(localStoreSpy.setItem).toHaveBeenCalledWith('JWT_TOKEN', mockToken);
    expect(localStoreSpy.setItem).toHaveBeenCalledWith('Ltemplate_USER', mockUser);
    expect(service.user$.value).toEqual(mockUser);
  });

  it('should clear token and navigate to signin on signout', () => {
    service.signout();

    expect(service.isAuthenticated).toBe(false);
    expect(service.token).toBeNull();
    expect(localStoreSpy.setItem).toHaveBeenCalledWith('JWT_TOKEN', null);
    expect(localStoreSpy.setItem).toHaveBeenCalledWith('Ltemplate_USER', null);
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('sessions/signin');
  });
});
