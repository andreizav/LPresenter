import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { OverlayContainer } from '@angular/cdk/overlay';
import { ThemeService } from './theme.service';
import { THEME_IDS } from '../config/theme-colors';

describe('ThemeService', () => {
  let service: ThemeService;
  let overlayContainer: OverlayContainer;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ThemeService, OverlayContainer]
    });

    service = TestBed.inject(ThemeService);
    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    const overlayElement = overlayContainer.getContainerElement();
    overlayElement.className = 'cdk-overlay-container';
    document.documentElement.className = '';
    document.body.className = '';
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return available themes list', () => {
    const themes = service.getAvailableThemes();
    expect(themes).toBeDefined();
    expect(themes.length).toBeGreaterThan(0);
    expect(themes.some(t => t.id === THEME_IDS.NAVY_LIGHT)).toBe(true);
  });

  it('should return default active theme', () => {
    const active = service.getActiveTheme();
    expect(active).toBeDefined();
    expect(active.id).toBe(THEME_IDS.NAVY_LIGHT);
  });

  it('should switch active theme by valid theme id', () => {
    const success = service.setActiveThemeById(THEME_IDS.NAVY_DARK);
    expect(success).toBe(true);
    expect(service.getActiveTheme().id).toBe(THEME_IDS.NAVY_DARK);
    expect(document.body.classList.contains(THEME_IDS.NAVY_DARK)).toBe(true);
  });

  it('should return false when setting invalid theme id', () => {
    const success = service.setActiveThemeById('non-existent-theme-xyz');
    expect(success).toBe(false);
  });

  it('should create and add a custom theme', () => {
    const customTheme = service.addCustomTheme('Sunset Gold', 'light');
    expect(customTheme).toBeDefined();
    expect(customTheme.name).toBe('Sunset Gold');
    expect(service.getAvailableThemes().some(t => t.id === customTheme.id)).toBe(true);
  });

  it('should toggle dark mode class on document and body elements', () => {
    service.setDarkMode(true);
    expect(document.documentElement.classList.contains('Ltemplate-navy-dark')).toBe(true);
    expect(document.body.classList.contains('Ltemplate-navy-dark')).toBe(true);

    service.setDarkMode(false);
    expect(document.documentElement.classList.contains('Ltemplate-navy-dark')).toBe(false);
    expect(document.body.classList.contains('Ltemplate-navy-dark')).toBe(false);
  });

  it('should expose reactive signals for activeTheme, isDarkMode, and currentThemeId', () => {
    expect(service.activeTheme().id).toBe(THEME_IDS.NAVY_LIGHT);
    expect(service.isDarkMode()).toBe(false);
    expect(service.currentThemeId()).toBe(THEME_IDS.NAVY_LIGHT);

    service.setActiveThemeById(THEME_IDS.NAVY_DARK);
    expect(service.activeTheme().id).toBe(THEME_IDS.NAVY_DARK);
    expect(service.isDarkMode()).toBe(true);
    expect(service.currentThemeId()).toBe(THEME_IDS.NAVY_DARK);
  });
});
