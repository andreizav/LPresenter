import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { AutoHideTooltipComponent } from './auto-hide-tooltip.component';

describe('AutoHideTooltipComponent', () => {
  let component: AutoHideTooltipComponent;
  let fixture: ComponentFixture<AutoHideTooltipComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ AutoHideTooltipComponent ],
      imports: [
        FormsModule,
        ReactiveFormsModule,
        MatTooltipModule,
        MatSelectModule,
        MatFormFieldModule,
        MatButtonModule,
        NoopAnimationsModule
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AutoHideTooltipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
