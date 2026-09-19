import { Component, OnInit, OnDestroy, EventEmitter, Input, ViewChildren, Output, Renderer2, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { commonMaterialModules } from '../../material-imports';
import { ThemeService } from '../../services/theme.service';
import { LayoutService, ILayoutConf } from '../../services/layout.service';
import { TranslateService } from '@ngx-translate/core';
import { TranslateModule } from '@ngx-translate/core';
import { JwtAuthService } from '../../services/auth/jwt-auth.service';
import { SearchModule } from '../../search/search.module';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-header-side',
    templateUrl: './header-side.template.html',
    standalone: true,
    imports: [
      CommonModule,
      RouterModule,
      ...commonMaterialModules,
      TranslateModule,
      SearchModule
    ]
})
export class HeaderSideComponent implements OnInit, OnDestroy {
  @Input() notificPanel;
  public availableLangs = [{
    name: 'EN',
    code: 'en',
    flag: 'us'
  }, {
    name: 'ES',
    code: 'es',
    flag: 'es'
  }];
  currentLang = this.availableLangs[0];

  public themes: any[] = [];
  public activeTheme: any;
  private layoutSub: Subscription;

  public get layoutConf(): ILayoutConf {
    return this.layout.layoutConf;
  }

  constructor(
    private themeService: ThemeService,
    private layout: LayoutService,
    public translate: TranslateService,
    private renderer: Renderer2,
    private cdr: ChangeDetectorRef,
    public jwtAuth: JwtAuthService
  ) {}

  ngOnInit() {
    this.themes = this.themeService.getAvailableThemes();
    this.activeTheme = this.themeService.getActiveTheme();
    this.layoutSub = this.layout.layoutConf$.subscribe(() => {
      this.cdr.markForCheck();
    });
    this.translate.use(this.currentLang.code);
  }

  ngOnDestroy() {
    if (this.layoutSub) {
      this.layoutSub.unsubscribe();
    }
  }

  setLang(lng) {
    this.currentLang = lng;
    this.translate.use(lng.code);
  }

  changeTheme(themeId: string) {
    this.themeService.setActiveThemeById(themeId);
  }

  toggleNotific() {
    this.notificPanel.toggle();
  }

  toggleSidenav() {
    if (this.layout.layoutConf.sidebarStyle === 'closed') {
      return this.layout.publishLayoutChange({
        sidebarStyle: 'full'
      });
    }
    this.layout.publishLayoutChange({
      sidebarStyle: 'closed'
    });
  }

  toggleCollapse() {
    // compact --> full
    if (this.layout.layoutConf.sidebarStyle === 'compact') {
      return this.layout.publishLayoutChange({
        sidebarStyle: 'full',
        sidebarCompactToggle: false
      });
    }

    // * --> compact
    this.layout.publishLayoutChange({
      sidebarStyle: 'compact',
      sidebarCompactToggle: true
    });
  }

  onSearch(e) {
    //   console.log(e)
  }
}

