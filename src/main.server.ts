import { bootstrapApplication } from '@angular/platform-browser';
import { mergeApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
export default () => bootstrapApplication(AppComponent, mergeApplicationConfig(appConfig, {
  providers: [provideServerRendering()]
}));
