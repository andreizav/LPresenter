import { Component, OnInit } from '@angular/core';
import { LtemplateAnimations } from 'app/shared/animations/ltemplate-animations';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
    selector: 'app-error',
    templateUrl: './error.component.html',
    animations: LtemplateAnimations,
    standalone: true,
    imports: [
      CommonModule,
      RouterModule,
      MatButtonModule
    ]
})
export class ErrorComponent implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
