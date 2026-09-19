import { Component, OnInit } from '@angular/core';
import { LtemplateAnimations } from 'app/shared/animations/ltemplate-animations';

import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
    selector: 'app-not-found',
    templateUrl: './not-found.component.html',
    styleUrls: ['./not-found.component.scss'],
    animations: LtemplateAnimations,
    standalone: true,
    imports: [
      CommonModule,
      RouterModule,
      MatButtonModule
    ]
})
export class NotFoundComponent implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
