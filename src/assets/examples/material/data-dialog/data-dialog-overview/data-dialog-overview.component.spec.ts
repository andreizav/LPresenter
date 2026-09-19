import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';

import { DataDialogOverviewComponent } from './data-dialog-overview.component';

describe('DataDialogOverviewComponent', () => {
  let component: DataDialogOverviewComponent;
  let fixture: ComponentFixture<DataDialogOverviewComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ DataDialogOverviewComponent ],
      imports: [ CommonModule, MatDialogModule ],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { animal: 'panda' } }
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DataDialogOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
