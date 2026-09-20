import { Injectable, Renderer2, signal, computed } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { BehaviorSubject } from 'rxjs';
import { ThemeService } from './theme.service';
import { config } from 'config';

export interface ILayoutConf {
  navigationPos?: string; // side, top
  sidebarStyle?: string; // full, compact, closed
  sidebarCompactToggle?: boolean; // sidebar expandable on hover
  sidebarColor?: string; // Sidebar background color
  dir?: string; // ltr, rtl
  isMobile?: boolean; // updated automatically
  useBreadcrumb?: boolean; // Breadcrumb enabled/disabled
  breadcrumb?: string; // simple, title
  topbarFixed?: boolean; // Fixed header
  matTheme?: string; // material theme. Ltemplate-navy, Ltemplate-navy-dark
}
export interface ILayoutChangeOptions {
  duration?: number;
  transitionClass?: boolean;
}
interface IAdjustScreenOptions {
  browserEvent?: any;
  route?: string;
}

@Injectable({
  providedIn: 'root',
})
export class LayoutService {
  // Signals State
  private _layoutConf = signal<ILayoutConf>({});
  public readonly layoutConfSignal = this._layoutConf.asReadonly();
  public readonly isMobileSignal = signal<boolean>(false);
  public readonly currentTheme = computed(() => this._layoutConf().matTheme || 'Ltemplate-navy');
  public readonly isCompact = computed(() => this._layoutConf().sidebarStyle === 'compact');
  public readonly isDarkTheme = computed(() => (this.currentTheme() || '').includes('dark'));

  // Property compatibility for template access: `layout.layoutConf.useBreadcrumb`
  public get layoutConf(): ILayoutConf {
    return this._layoutConf();
  }
  public set layoutConf(conf: ILayoutConf) {
    this._layoutConf.set(conf);
  }

  // Observable bridge
  public readonly layoutConf$ = toObservable(this._layoutConf);
  public isMobile: boolean = false;
  public currentRoute: string = '';
//   public fullWidthRoutes = ['shop'];
  public fullWidthRoutes = [];

  constructor(private themeService: ThemeService) {
    this.setAppLayout();
  }

  setAppLayout() {
    // ********** SET DEFAULT LAYOUT **********
    let defaultLayout: ILayoutConf = {
      navigationPos: 'side', // side, top
      sidebarStyle: 'full', // full, compact, closed
      sidebarCompactToggle: false, // if "sidebarStyle" is "compact" make it true
      dir: 'ltr', // ltr, rtl
      useBreadcrumb: true, 
      topbarFixed: false,
      sidebarColor: 'sidebar-dark', // sidebar-dark, sidebar-light
      matTheme: 'Ltemplate-navy-dark', // Ltemplate-navy, Ltemplate-navy-dark
      breadcrumb: 'simple', // simple, title
    };
    this.publishLayoutChange(defaultLayout);
  }

  publishLayoutChange(lc: ILayoutConf) {
    // if (this.layoutConf.matTheme !== lc.matTheme && lc.matTheme) {
      let themeId: string | null = null;
      try {
        themeId = localStorage.getItem(config.themeLocalStorageKey);
      } catch (e) {
        console.log('Error getting theme from local storage', e);
      }
      const activeThemeId = themeId || lc.matTheme;
      if (activeThemeId) {
        this.themeService.setActiveThemeById(activeThemeId);
      }
    // }

    const merged = Object.assign({}, this._layoutConf(), lc);
    this._layoutConf.set(merged);
  }

  applyMatTheme(themeId: string) {
    this.themeService.setActiveThemeById(themeId);
  }

  adjustLayout(options: IAdjustScreenOptions = {}) {
    let sidebarStyle: string;
    this.isMobile = this.isSm();
    this.isMobileSignal.set(this.isMobile);
    this.currentRoute = options.route || this.currentRoute;
    sidebarStyle = this.isMobile ? 'closed' : 'full';

    if (this.currentRoute) {
      this.fullWidthRoutes.forEach((route) => {
        if (this.currentRoute.indexOf(route) !== -1) {
          sidebarStyle = 'closed';
        }
      });
    }

    this.publishLayoutChange({
      isMobile: this.isMobile,
      sidebarStyle,
    });
  }
  isSm() {
    return window.matchMedia(`(max-width: 959px)`).matches;
  }
}
