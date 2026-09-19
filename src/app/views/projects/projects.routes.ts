import { Routes } from '@angular/router';
import { ProjectsListComponent } from './projects-list/projects-list.component';
import { ProjectViewerComponent } from './project-viewer/project-viewer.component';

export const ProjectsRoutes: Routes = [
  {
    path: '',
    component: ProjectsListComponent,
    data: { title: 'GitHub Projects', breadcrumb: 'PROJECTS' }
  },
  {
    path: ':id/view',
    component: ProjectViewerComponent,
    data: { title: 'Project Viewer', breadcrumb: 'VIEWER' }
  }
];
