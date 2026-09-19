import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription } from 'rxjs';

import { ProjectService } from '../project.service';
import { GithubProject } from '../../../shared/models/project.model';

@Component({
  selector: 'app-project-viewer',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  templateUrl: './project-viewer.component.html',
  styles: [`
    :host {
      display: block;
      width: 100%;
      padding: 16px 20px;
    }

    .viewer-card {
      background: rgb(var(--bg-card, 255, 255, 255));
      border: 1px solid rgba(var(--fg-divider, 226, 232, 240), 0.8);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
    }

    :host-context(.Ltemplate-navy-dark) .viewer-card {
      background: #0f172a;
      border-color: #1e293b;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }

    .viewer-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 18px;
      background: rgba(var(--bg-card, 255, 255, 255), 0.98);
      border-bottom: 1px solid rgba(var(--fg-divider, 226, 232, 240), 0.8);
      gap: 12px;
    }

    :host-context(.Ltemplate-navy-dark) .viewer-toolbar {
      background: #1e293b;
      border-bottom-color: #334155;
    }

    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .project-name {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 320px;
    }

    :host-context(.Ltemplate-navy-dark) .project-name {
      color: #f8fafc;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-running {
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
    }

    :host-context(.Ltemplate-navy-dark) .status-running {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border-color: rgba(52, 211, 153, 0.3);
    }

    .status-stopped {
      background: #fffbeb;
      color: #b45309;
      border: 1px solid #fde68a;
    }

    :host-context(.Ltemplate-navy-dark) .status-stopped {
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
      border-color: rgba(251, 191, 36, 0.3);
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }

    .status-dot.running {
      background: #10b981;
      animation: pulse 2s infinite;
    }

    .status-dot.stopped {
      background: #f59e0b;
    }

    .port-pill {
      font-family: ui-monospace, monospace;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 6px;
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
    }

    :host-context(.Ltemplate-navy-dark) .port-pill {
      background: rgba(59, 130, 246, 0.15);
      color: #60a5fa;
      border-color: rgba(96, 165, 250, 0.3);
    }

    .iframe-wrapper {
      position: relative;
      width: 100%;
      height: calc(100vh - 210px);
      min-height: 520px;
      background: #0b0f19;
      overflow: hidden;
    }

    .iframe-wrapper iframe {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      border: none;
      background: #ffffff;
    }

    .stopped-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      gap: 16px;
      z-index: 10;
    }

    :host-context(.Ltemplate-navy-dark) .stopped-overlay {
      background: #0f172a;
    }

    .stopped-overlay mat-icon {
      font-size: 56px;
      width: 56px;
      height: 56px;
      color: #64748b;
      opacity: 0.8;
    }

    .stopped-overlay p {
      color: #475569;
      font-size: 14px;
    }

    :host-context(.Ltemplate-navy-dark) .stopped-overlay p {
      color: #94a3b8;
    }

    .loading-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.85);
      gap: 16px;
      z-index: 10;
      pointer-events: none;
    }

    :host-context(.Ltemplate-navy-dark) .loading-overlay {
      background: rgba(15, 23, 42, 0.85);
    }

    .loading-overlay p {
      color: #475569;
      font-size: 13px;
    }

    :host-context(.Ltemplate-navy-dark) .loading-overlay p {
      color: #94a3b8;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }
  `]
})
export class ProjectViewerComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private projectService = inject(ProjectService);

  project = signal<GithubProject | null>(null);
  isActionLoading = signal(false);
  iframeLoading = signal(false);
  reloadNonce = signal(0);
  private sub: Subscription | null = null;
  private loadTimer: any = null;

  safeUrl = computed<SafeResourceUrl | null>(() => {
    const p = this.project();
    const nonce = this.reloadNonce();
    if (p?.preview_url && p.status === 'running') {
      const url = nonce > 0 ? `${p.preview_url}?_t=${nonce}` : p.preview_url;
      return this.sanitizer.bypassSecurityTrustResourceUrl(url);
    }
    return null;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/projects']);
      return;
    }
    this.loadProject(id);
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.loadTimer) {
      clearTimeout(this.loadTimer);
    }
  }

  private loadProject(id: string): void {
    this.sub = this.projectService.getProject(id).subscribe({
      next: (p) => {
        this.project.set(p);
        if (p.status === 'running') {
          this.triggerIframeLoad();
        }
      },
      error: () => this.router.navigate(['/projects'])
    });
  }

  private triggerIframeLoad(): void {
    this.iframeLoading.set(true);
    if (this.loadTimer) clearTimeout(this.loadTimer);
    // Auto-clear loading overlay after 1.5s safety window
    this.loadTimer = setTimeout(() => {
      this.iframeLoading.set(false);
    }, 1500);
  }

  goBack(): void {
    this.router.navigate(['/projects']);
  }

  onIframeLoaded(): void {
    this.iframeLoading.set(false);
    if (this.loadTimer) clearTimeout(this.loadTimer);
  }

  reloadIframe(): void {
    this.triggerIframeLoad();
    this.reloadNonce.update(n => n + 1);
  }

  openExternal(): void {
    const p = this.project();
    if (p?.preview_url) {
      window.open(p.preview_url, '_blank');
    }
  }

  startProject(): void {
    const p = this.project();
    if (!p) return;
    this.isActionLoading.set(true);
    this.projectService.startProject(p.id).subscribe({
      next: (updated) => {
        this.project.set(updated);
        this.isActionLoading.set(false);
        this.triggerIframeLoad();
      },
      error: () => this.isActionLoading.set(false)
    });
  }


  stopProject(): void {
    const p = this.project();
    if (!p) return;
    this.isActionLoading.set(true);
    this.projectService.stopProject(p.id).subscribe({
      next: (updated) => {
        this.project.set(updated);
        this.isActionLoading.set(false);
        this.iframeLoading.set(false);
      },
      error: () => this.isActionLoading.set(false)
    });
  }
}
