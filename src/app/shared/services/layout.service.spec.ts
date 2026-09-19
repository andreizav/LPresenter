import { TestBed } from '@angular/core/testing';
import { LayoutService, ILayoutConf } from './layout.service';
import { ThemeService } from './theme.service';

describe('LayoutService', () => {
  let service: LayoutService;
  let themeServiceSpy: jasmine.SpyObj<ThemeService>;

  beforeEach(() => {
    themeServiceSpy = jasmine.createSpyObj('ThemeService', ['setActiveThemeById']);

    TestBed.configureTestingModule({
      providers: [
        LayoutService,
        { provide: ThemeService, useValue: themeServiceSpy }
      ]
    });

    service = TestBed.inject(LayoutService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize with default layout configuration', () => {
    expect(service.layoutConf).toBeDefined();
    expect(service.layoutConf.navigationPos).toBe('side');
    expect(service.layoutConf.sidebarStyle).toBe('full');
    expect(service.layoutConf.dir).toBe('ltr');
  });

  it('should publish layout changes and notify subscribers', (done) => {
    const updatedConf: ILayoutConf = {
      navigationPos: 'top',
      sidebarStyle: 'compact',
      dir: 'rtl'
    };

    service.layoutConf$.subscribe(conf => {
      if (conf.navigationPos === 'top') {
        expect(conf.sidebarStyle).toBe('compact');
        expect(conf.dir).toBe('rtl');
        done();
      }
    });

    service.publishLayoutChange(updatedConf);
  });

  it('should delegate applyMatTheme to ThemeService', () => {
    service.applyMatTheme('Ltemplate-navy-dark');
    expect(themeServiceSpy.setActiveThemeById).toHaveBeenCalledWith('Ltemplate-navy-dark');
  });

  it('should expose reactive signals for layoutConfSignal, isCompact, isMobileSignal, and currentTheme', () => {
    expect(service.layoutConfSignal().navigationPos).toBe('side');
    expect(service.isCompact()).toBe(false);
    expect(service.currentTheme()).toBe('Ltemplate-navy');
    expect(typeof service.isMobileSignal()).toBe('boolean');

    service.publishLayoutChange({ sidebarStyle: 'compact', matTheme: 'Ltemplate-navy-dark' });
    expect(service.isCompact()).toBe(true);
    expect(service.currentTheme()).toBe('Ltemplate-navy-dark');
    expect(service.isDarkTheme()).toBe(true);
  });
});
