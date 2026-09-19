import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface IMenuItem {
  type: 'link' | 'dropDown' | 'icon' | 'separator' | 'extLink';
  name?: string;
  state?: string;
  icon?: string;
  svgIcon?: string;
  tooltip?: string;
  disabled?: boolean;
  sub?: IChildItem[];
  badges?: IBadge[];
}

export interface IChildItem {
  type?: string;
  name: string;
  state?: string;
  icon?: string;
  svgIcon?: string;
  sub?: IChildItem[];
}

export interface IBadge {
  color: string;
  value: string;
}

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  // Navigation arrays per Ltemplate integration guidelines
  plainMenu: IMenuItem[] = [
    {
      name: 'Projects',
      type: 'link',
      tooltip: 'Projects',
      icon: 'folder_special',
      state: 'projects'
    }
  ];

  iconMenu: IMenuItem[] = [
    {
      name: 'Projects',
      type: 'link',
      tooltip: 'Projects',
      icon: 'folder_special',
      state: 'projects'
    }
  ];

  iconTypeMenuTitle = 'LPresenter';
  menuItems = new BehaviorSubject<IMenuItem[]>(this.plainMenu);
  menuItems$ = this.menuItems.asObservable();

  constructor() { }

  publishNavigationChange(menuType: string) {
    switch (menuType) {
      case 'separator-menu':
        this.menuItems.next(this.plainMenu);
        break;
      case 'icon-menu':
        this.menuItems.next(this.iconMenu);
        break;
      default:
        this.menuItems.next(this.plainMenu);
    }
  }
}
