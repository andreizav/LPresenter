import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeaderSideComponent } from './header-side.component';
import { LayoutService } from '../../services/layout.service';
import { ThemeService } from '../../services/theme.service';
import { TranslateModule } from '@ngx-translate/core';
import { JwtAuthService } from '../../services/auth/jwt-auth.service';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

describe('HeaderSideComponent', () => {
  let component: HeaderSideComponent;
  let fixture: ComponentFixture<HeaderSideComponent>;
  let layoutService: LayoutService;
  let themeServiceSpy: jasmine.SpyObj<ThemeService>;
  let jwtAuthServiceSpy: jasmine.SpyObj<JwtAuthService>;

  beforeEach(async () => {
    themeServiceSpy = jasmine.createSpyObj('ThemeService', ['getAvailableThemes', 'getActiveTheme', 'setActiveThemeById']);
    themeServiceSpy.getAvailableThemes.and.returnValue([{ id: 'Ltemplate-navy', name: 'Navy', mode: 'light' }]);
    themeServiceSpy.getActiveTheme.and.returnValue({ id: 'Ltemplate-navy', name: 'Navy', mode: 'light' });

    jwtAuthServiceSpy = jasmine.createSpyObj('JwtAuthService', ['signout']);

    await TestBed.configureTestingModule({
      imports: [HeaderSideComponent, NoopAnimationsModule, TranslateModule.forRoot()],
      providers: [
        LayoutService,
        { provide: ThemeService, useValue: themeServiceSpy },
        { provide: JwtAuthService, useValue: jwtAuthServiceSpy },
        { provide: ActivatedRoute, useValue: { params: of({}) } }
      ]
    }).compileComponents();

    layoutService = TestBed.inject(LayoutService);
    fixture = TestBed.createComponent(HeaderSideComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and initialize layoutConf with full sidebar', () => {
    expect(component).toBeTruthy();
    expect(component.layoutConf.sidebarStyle).toBe('full');
  });

  it('should close sidebar when toggleSidenav is called from full state, and reopen when called again', () => {
    // Initial state is full
    expect(layoutService.layoutConf.sidebarStyle).toBe('full');

    // First toggle: full -> closed
    component.toggleSidenav();
    expect(layoutService.layoutConf.sidebarStyle).toBe('closed');
    expect(component.layoutConf.sidebarStyle).toBe('closed');

    // Second toggle: closed -> full (reopen)
    component.toggleSidenav();
    expect(layoutService.layoutConf.sidebarStyle).toBe('full');
    expect(component.layoutConf.sidebarStyle).toBe('full');
  });

  it('should toggle collapse between compact and full styles', () => {
    // Starting from full
    expect(layoutService.layoutConf.sidebarStyle).toBe('full');

    // Toggle collapse: full -> compact
    component.toggleCollapse();
    expect(layoutService.layoutConf.sidebarStyle).toBe('compact');
    expect(layoutService.layoutConf.sidebarCompactToggle).toBe(true);

    // Toggle collapse: compact -> full
    component.toggleCollapse();
    expect(layoutService.layoutConf.sidebarStyle).toBe('full');
    expect(layoutService.layoutConf.sidebarCompactToggle).toBe(false);
  });
});
