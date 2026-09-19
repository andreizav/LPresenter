import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ProjectService } from '../project.service';
import { ThemeService } from '../../../shared/services/theme.service';
import { GithubProject } from '../../../shared/models/project.model';
import { AddProjectDialogComponent } from '../add-project-dialog/add-project-dialog.component';

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDialogModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './projects-list.component.html'
})
export class ProjectsListComponent implements OnInit {
  // Service injections via inject()
  projectService = inject(ProjectService);
  themeService = inject(ThemeService);
  private dialog = inject(MatDialog);
  private router = inject(Router);

  // Expose signals from services
  projects = this.projectService.projects;
  isLoading = this.projectService.isLoading;
  errorMessage = this.projectService.errorMessage;
  isDarkMode = this.themeService.isDarkMode;
  activeTheme = this.themeService.activeTheme;

  // Track which project IDs are currently performing an action using Signals
  readonly actionInProgress = signal<Set<string>>(new Set());

  ngOnInit(): void {
    this.projectService.loadProjects().subscribe({
      error: (err: unknown) => {
        console.error('Error fetching projects:', err);
      }
    });
  }

  openAddProjectDialog(): void {
    const dialogRef = this.dialog.open(AddProjectDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: false
    });

    dialogRef.afterClosed().subscribe((_result: GithubProject | undefined) => {
      // Projects signal is updated reactively by ProjectStateService
    });
  }

  startProject(project: GithubProject): void {
    this.setActionInProgress(project.id, true);
    this.projectService.startProject(project.id).subscribe({
      next: (updated) => {
        this.setActionInProgress(project.id, false);
        if (updated.status === 'running') {
          this.router.navigate(['/projects', project.id, 'view']);
        }
      },
      error: () => this.setActionInProgress(project.id, false)
    });
  }

  stopProject(project: GithubProject): void {
    this.setActionInProgress(project.id, true);
    this.projectService.stopProject(project.id).subscribe({
      next: () => this.setActionInProgress(project.id, false),
      error: () => this.setActionInProgress(project.id, false)
    });
  }

  openViewer(project: GithubProject): void {
    this.router.navigate(['/projects', project.id, 'view']);
  }

  deleteProject(project: GithubProject): void {
    this.setActionInProgress(project.id, true);
    this.projectService.deleteProject(project.id).subscribe({
      next: () => this.setActionInProgress(project.id, false),
      error: () => this.setActionInProgress(project.id, false)
    });
  }

  isActionInProgress(id: string): boolean {
    return this.actionInProgress().has(id);
  }

  private setActionInProgress(id: string, inProgress: boolean): void {
    this.actionInProgress.update((current) => {
      const next = new Set(current);
      if (inProgress) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }
}
