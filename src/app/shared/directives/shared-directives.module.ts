import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayoutModule } from '@angular/cdk/layout';

import { FontSizeDirective } from './font-size.directive';
import { ScrollToDirective } from './scroll-to.directive';
import { AppDropdownDirective } from './dropdown.directive';
import { DropdownAnchorDirective } from './dropdown-anchor.directive';
import { DropdownLinkDirective } from './dropdown-link.directive';
import { LtemplateSideNavToggleDirective } from './ltemplate-side-nav-toggle.directive';
import { LtemplateSidenavHelperDirective, LtemplateSidenavTogglerDirective } from './ltemplate-sidenav-helper/ltemplate-sidenav-helper.directive';
import { LtemplateHighlightDirective } from './ltemplate-highlight.directive';
import { AutoFocusDirective } from './auto-focus.directive';

// Standalone directives that need to be imported
const standaloneDirectives = [
  AppDropdownDirective,
  DropdownAnchorDirective,
  DropdownLinkDirective
];

// Non-standalone directives that need to be declared
const nonStandaloneDirectives = [
  AutoFocusDirective,
  FontSizeDirective,
  ScrollToDirective,
  LtemplateSideNavToggleDirective,
  LtemplateSidenavHelperDirective,
  LtemplateSidenavTogglerDirective,
  LtemplateHighlightDirective
];

@NgModule({
  imports: [
    CommonModule,
    LayoutModule,
    // Import all standalone directives
    ...standaloneDirectives
  ],
  declarations: [
    // Only declare non-standalone directives
    ...nonStandaloneDirectives
  ],
  exports: [
    // Export both standalone and non-standalone directives
    ...standaloneDirectives,
    ...nonStandaloneDirectives
  ]
})
export class SharedDirectivesModule { }