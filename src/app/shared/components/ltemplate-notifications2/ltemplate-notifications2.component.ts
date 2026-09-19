import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatSidenavModule } from '@angular/material/sidenav';

@Component({
    selector: 'ltemplate-notifications2',
    templateUrl: './ltemplate-notifications2.component.html',
    styleUrls: ['./ltemplate-notifications2.component.scss'],
    standalone: true,
    imports: [CommonModule, MatSidenavModule]
})
export class LtemplateNotifications2Component implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
