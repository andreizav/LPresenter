import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { TextFieldModule } from '@angular/cdk/text-field';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { AutoResizingTexareaComponent } from './auto-resizing-texarea.component';

describe('AutoResizingTexareaComponent', () => {
  let component: AutoResizingTexareaComponent;
  let fixture: ComponentFixture<AutoResizingTexareaComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ AutoResizingTexareaComponent ],
      imports: [
        TextFieldModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        NoopAnimationsModule
      ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AutoResizingTexareaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
