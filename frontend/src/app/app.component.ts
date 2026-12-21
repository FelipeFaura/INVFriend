import { Component } from "@angular/core";

@Component({
  selector: "app-root",
  template: `
    <a href="#main-content" class="skip-link">{{ 'skipMain' | translate }}</a>
    <main id="main-content" role="main">
      <router-outlet></router-outlet>
    </main>
    <app-notification></app-notification>
  `,
  styles: [],
})
export class AppComponent {
  title = "INVFriend";
}
