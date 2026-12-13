import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { migrateLegacyUrl } from './app/legacy-url';

const legacy = migrateLegacyUrl(window.location.href, document.baseURI);
if (legacy) window.history.replaceState(window.history.state, '', legacy);

bootstrapApplication(AppComponent, appConfig)
  .catch(err => console.error(err));
