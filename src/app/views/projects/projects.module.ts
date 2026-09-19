import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ProjectsRoutes } from './projects.routes';

@NgModule({
  imports: [
    RouterModule.forChild(ProjectsRoutes)
  ]
})
export class ProjectsModule { }
