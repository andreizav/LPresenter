import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
import { Subject } from 'rxjs';
import { JwtAuthService } from '../../../shared/services/auth/jwt-auth.service';
import { LtemplateAnimations } from 'app/shared/animations/ltemplate-animations';

import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DividerComponent } from 'app/shared/components/divider/divider.component';

@Component({
  selector: 'app-signin',
  templateUrl: './signin.component.html',
  styleUrls: ['./signin.component.scss'],
  animations: LtemplateAnimations,
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatProgressBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatTooltipModule,
    DividerComponent
  ]
})
export class SigninComponent implements OnInit, OnDestroy {
  @ViewChild(MatProgressBar) progressBar: MatProgressBar;
  @ViewChild(MatButton) submitButton: MatButton;

  isLoading = false;
  signupForm: UntypedFormGroup;
  hidePassword = true;
  errorMsg = '';
  private _unsubscribeAll: Subject<any>;

  constructor(
    private fb: UntypedFormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    public jwtAuth: JwtAuthService
  ) {
    this._unsubscribeAll = new Subject();
  }

  ngOnInit(): void {
    this.signupForm = this.fb.group({
      email: ['admin@lpresenter.io', [Validators.required, Validators.email]],
      password: ['admin123', Validators.required],
      remember: [true]
    });

    // Clear error message when user types
    this.signupForm.valueChanges.subscribe(() => {
      if (this.errorMsg) {
        this.errorMsg = '';
      }
    });
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next(1);
    this._unsubscribeAll.complete();
  }

  fillCredentials(type: 'admin' | 'demo'): void {
    this.errorMsg = '';
    if (type === 'admin') {
      this.signupForm.patchValue({
        email: 'admin@lpresenter.io',
        password: 'admin123'
      });
    } else {
      this.signupForm.patchValue({
        email: 'demo@lpresenter.io',
        password: 'demo123'
      });
    }
  }

  onSubmit(): void {
    if (this.signupForm.invalid || this.isLoading) {
      return;
    }

    const { email, password } = this.signupForm.value;
    this.isLoading = true;
    this.errorMsg = '';

    this.jwtAuth.signin(email.trim(), password).subscribe({
      next: () => {
        this.isLoading = false;
        const targetUrl = this.jwtAuth.return && this.jwtAuth.return !== '/' ? this.jwtAuth.return : '/projects';
        this.router.navigateByUrl(targetUrl);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err.message || 'Invalid email or password';
      }
    });
  }

  signInWithGoogle(): void {
    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMsg = '';

    // Connect via backend Google OAuth endpoint
    const googlePayload = {
      email: 'andrey@google.com',
      name: 'Google User',
      avatar: 'assets/images/face-7.jpg'
    };

    this.jwtAuth.signinWithGoogle(googlePayload).subscribe({
      next: () => {
        this.isLoading = false;
        const targetUrl = this.jwtAuth.return && this.jwtAuth.return !== '/' ? this.jwtAuth.return : '/projects';
        this.router.navigateByUrl(targetUrl);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err.message || 'Google sign-in failed. Please try standard sign-in.';
      }
    });
  }
}
