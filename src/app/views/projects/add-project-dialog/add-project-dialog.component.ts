import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { ProjectService } from '../project.service';
import { GithubProjectCreate } from '../../../shared/models/project.model';

@Component({
  selector: 'app-add-project-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './add-project-dialog.component.html',
  styleUrls: ['./add-project-dialog.component.scss']
})
export class AddProjectDialogComponent {
  private dialogRef = inject(MatDialogRef<AddProjectDialogComponent>);
  private fb = inject(FormBuilder);
  private projectService = inject(ProjectService);
  private snackBar = inject(MatSnackBar);

  // Strictly typed reactive form matching specification
  readonly projectForm: FormGroup<{
    githubUrl: FormControl<string | null>;
    name: FormControl<string | null>;
    dbName: FormControl<string | null>;
  }> = this.fb.group({
    githubUrl: this.fb.control<string | null>('', [
      Validators.required,
      Validators.pattern(/^https?:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/)
    ]),
    name: this.fb.control<string | null>(''),
    dbName: this.fb.control<string | null>('')
  });

  // Local state signals
  readonly isSubmitting = signal<boolean>(false);
  readonly errorText = signal<string | null>(null);

  onSubmit(): void {
    if (this.projectForm.invalid || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorText.set(null);

    const raw = this.projectForm.getRawValue();
    const payload: GithubProjectCreate = {
      github_url: (raw.githubUrl ?? '').trim(),
      name: raw.name?.trim() ? raw.name.trim() : null,
      db_name: raw.dbName?.trim() ? raw.dbName.trim() : null
    };

    this.projectService.addProject(payload).subscribe({
      next: (project) => {
        this.isSubmitting.set(false);
        this.snackBar.open(`Project "${project.name}" added successfully!`, 'Close', {
          duration: 3500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['bg-emerald-600', 'text-white']
        });
        this.dialogRef.close(project);
      },
      error: (err: { error?: { detail?: string }; message?: string }) => {
        this.isSubmitting.set(false);
        const msg = err.error?.detail || err.message || 'Failed to add project';
        this.errorText.set(msg);
        this.snackBar.open(`Error: ${msg}`, 'Close', {
          duration: 4000,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['bg-red-600', 'text-white']
        });
      }
    });
  }
}
