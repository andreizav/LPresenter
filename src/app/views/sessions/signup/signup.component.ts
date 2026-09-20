import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { JwtAuthService } from '../../../shared/services/auth/jwt-auth.service';
import { LtemplateAnimations } from 'app/shared/animations/ltemplate-animations';

import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { DividerComponent } from 'app/shared/components/divider/divider.component';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss'],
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
    MatTooltipModule,
    MatCheckboxModule,
    DividerComponent
  ]
})
export class SignupComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  public jwtAuth = inject(JwtAuthService);

  // Signals for state management
  isLoading = signal<boolean>(false);
  hidePassword = signal<boolean>(true);
  errorMsg = signal<string>('');

  // Strictly typed form
  signupForm: FormGroup<{
    email: FormControl<string | null>;
    password: FormControl<string | null>;
    agreed: FormControl<boolean | null>;
  }>;

  ngOnInit(): void {
    this.signupForm = this.fb.group({
      email: this.fb.control<string | null>('', [Validators.required, Validators.email]),
      password: this.fb.control<string | null>('', [Validators.required, Validators.minLength(8)]),
      agreed: this.fb.control<boolean | null>(false, [Validators.requiredTrue])
    });

    // Clear error message when user types
    this.signupForm.valueChanges.subscribe(() => {
      if (this.errorMsg()) {
        this.errorMsg.set('');
      }
    });
  }

  onSubmit(): void {
    if (this.signupForm.invalid || this.isLoading()) {
      return;
    }

    const { email, password } = this.signupForm.value;
    if (!email || !password) return;

    this.isLoading.set(true);
    this.errorMsg.set('');

    this.jwtAuth.signup({ email: email.trim(), password }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigateByUrl('/projects');
      },
      error: (err: Error) => {
        this.isLoading.set(false);
        this.errorMsg.set(err.message || 'Registration failed');
      }
    });
  }

  signInWithGoogle(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set('');

    // Connect via backend Google OAuth endpoint
    const googlePayload = {
      email: 'andrey@google.com',
      name: 'Google User',
      avatar: 'assets/images/face-7.jpg'
    };

    this.jwtAuth.signinWithGoogle(googlePayload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigateByUrl('/projects');
      },
      error: (err: Error) => {
        this.isLoading.set(false);
        this.errorMsg.set(err.message || 'Google sign-up failed. Please try standard sign-up.');
      }
    });
  }
}