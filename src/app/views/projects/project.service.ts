import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { GithubProject, GithubProjectCreate } from '../../shared/models/project.model';
import { environment } from 'environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private http = inject(HttpClient);

  // Dynamic API endpoint from environment
  readonly apiUrl = `${environment.apiURL}/api/projects`;

  // Signals-first state management
  projects = signal<GithubProject[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  loadProjects(): Observable<GithubProject[]> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    return this.http.get<GithubProject[]>(this.apiUrl).pipe(
      tap({
        next: (data) => {
          this.projects.set(data);
          this.isLoading.set(false);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'Failed to load projects');
          this.isLoading.set(false);
        }
      })
    );
  }

  addProject(payload: GithubProjectCreate): Observable<GithubProject> {
    return this.http.post<GithubProject>(this.apiUrl, payload).pipe(
      tap((newProject) => {
        this.projects.update((current) => [newProject, ...current]);
      })
    );
  }

  getProject(id: string): Observable<GithubProject> {
    return this.http.get<GithubProject>(`${this.apiUrl}/${id}`);
  }

  startProject(id: string): Observable<GithubProject> {
    return this.http.post<GithubProject>(`${this.apiUrl}/${id}/start`, {}).pipe(
      tap((updated) => {
        this.projects.update((current) =>
          current.map((p) => (p.id === updated.id ? updated : p))
        );
      })
    );
  }

  stopProject(id: string): Observable<GithubProject> {
    return this.http.post<GithubProject>(`${this.apiUrl}/${id}/stop`, {}).pipe(
      tap((updated) => {
        this.projects.update((current) =>
          current.map((p) => (p.id === updated.id ? updated : p))
        );
      })
    );
  }

  deleteProject(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        this.projects.update((current) => current.filter((p) => p.id !== id));
      })
    );
  }
}

// Re-export alias as ProjectStateService
export { ProjectService as ProjectStateService };
