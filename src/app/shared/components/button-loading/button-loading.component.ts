import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';

@Component({
    selector: 'button-loading',
    templateUrl: './button-loading.component.html',
    styleUrls: ['./button-loading.component.scss'],
    standalone: true,
    imports: [CommonModule, MatButtonModule]
})
export class ButtonLoadingComponent implements OnInit {

  @Input('loading') loading: boolean = false;
  @Input('btnClass') btnClass: string = '';
  @Input('raised') raised: boolean = true;
  @Input('loadingText') loadingText = 'Please wait';
  @Input('type') type: 'button' | 'submit' = 'submit';
  @Input('color') color: 'primary' | 'accent' | 'warn' = 'primary';

  constructor() { 
  }

  ngOnInit() {
  }

}
