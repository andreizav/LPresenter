import { PerfectScrollbarModule } from 'app/shared/components/perfect-scrollbar';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from "@angular/router";

import { TranslateModule } from '@ngx-translate/core';

import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { SigninComponent } from './signin/signin.component';
import { SignupComponent } from './signup/signup.component';
import { SessionsRoutes } from "./sessions.routing";
import { NotFoundComponent } from './not-found/not-found.component';
import { ErrorComponent } from './error/error.component';
import { commonMaterialModules, allMaterialModules } from 'app/shared/material-imports';
import { DividerComponent } from 'app/shared/components/divider/divider.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    ReactiveFormsModule,
    ...commonMaterialModules,
    ...allMaterialModules,
    PerfectScrollbarModule,
    DividerComponent,
    ForgotPasswordComponent,
    SigninComponent, 
    SignupComponent, 
    NotFoundComponent, 
    ErrorComponent, 
    RouterModule.forChild(SessionsRoutes)
  ],
  declarations: []
})
export class SessionsModule { }