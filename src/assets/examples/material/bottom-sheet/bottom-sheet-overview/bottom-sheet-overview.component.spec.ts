import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { MatBottomSheetModule, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatListModule } from '@angular/material/list';

import { BottomSheetOverviewComponent } from './bottom-sheet-overview.component';

describe('BottomSheetOverviewComponent', () => {
  let component: BottomSheetOverviewComponent;
  let fixture: ComponentFixture<BottomSheetOverviewComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ BottomSheetOverviewComponent ],
      imports: [ MatBottomSheetModule, MatListModule ],
      providers: [
        { provide: MatBottomSheetRef, useValue: { dismiss: jasmine.createSpy('dismiss') } }
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BottomSheetOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
