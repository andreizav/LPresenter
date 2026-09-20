import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { JwtAuthService } from '../../../shared/services/auth/jwt-auth.service';
import { LtemplateAnimations } from 'app/shared/animations/ltemplate-animations';

import { CommonModule } from '@angular/common';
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
export class SigninComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  public jwtAuth = inject(JwtAuthService);

  // Signals for state management
  isLoading = signal<boolean>(false);
  hidePassword = signal<boolean>(true);
  errorMsg = signal<string>('');

  // Strictly typed form
  signinForm: FormGroup<{
    email: FormControl<string | null>;
    password: FormControl<string | null>;
    remember: FormControl<boolean | null>;
  }>;

  ngOnInit(): void {
    this.signinForm = this.fb.group({
      email: this.fb.control<string | null>('admin@lpresenter.io', [Validators.required, Validators.email]),
      password: this.fb.control<string | null>('admin123', [Validators.required]),
      remember: this.fb.control<boolean | null>(true)
    });

    // Clear error message when user types
    this.signinForm.valueChanges.subscribe(() => {
      if (this.errorMsg()) {
        this.errorMsg.set('');
      }
    });
  }

  fillCredentials(type: 'admin' | 'demo'): void {
    this.errorMsg.set('');
    if (type === 'admin') {
      this.signinForm.patchValue({
        email: 'admin@lpresenter.io',
        password: 'admin123'
      });
    } else {
      this.signinForm.patchValue({
        email: 'demo@lpresenter.io',
        password: 'demo123'
      });
    }
  }

  onSubmit(): void {
    if (this.signinForm.invalid || this.isLoading()) {
      return;
    }

    const { email, password } = this.signinForm.value;
    if (!email || !password) return;

    this.isLoading.set(true);
    this.errorMsg.set('');

    this.jwtAuth.signin(email.trim(), password).subscribe({
      next: () => {
        this.isLoading.set(false);
        const targetUrl = this.jwtAuth.returnUrl && this.jwtAuth.returnUrl !== '/' ? this.jwtAuth.returnUrl : '/projects';
        this.router.navigateByUrl(targetUrl);
      },
      error: (err: Error) => {
        this.isLoading.set(false);
        this.errorMsg.set(err.message || 'Invalid email or password');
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
        const targetUrl = this.jwtAuth.returnUrl && this.jwtAuth.returnUrl !== '/' ? this.jwtAuth.returnUrl : '/projects';
        this.router.navigateByUrl(targetUrl);
      },
      error: (err: Error) => {
        this.isLoading.set(false);
        this.errorMsg.set(err.message || 'Google sign-in failed. Please try standard sign-in.');
      }
    });
  }
}
