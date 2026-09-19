import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatListModule } from '@angular/material/list';

@Component({
    selector: 'app-bottom-sheet-share',
    templateUrl: './bottom-sheet-share.component.html',
    styleUrls: ['./bottom-sheet-share.component.scss'],
    standalone: true,
    imports: [CommonModule, MatListModule]
})
export class BottomSheetShareComponent implements OnInit {
  constructor(private bottomSheetRef: MatBottomSheetRef<BottomSheetShareComponent>) {}

  ngOnInit() {}

  openLink(event: MouseEvent): void {
    this.bottomSheetRef.dismiss();
  }
}
