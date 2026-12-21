import { USE_EMULATOR as STORAGE_LOCAL } from "@angular/fire/compat/storage";
import { USE_EMULATOR as FIRESTORE_LOCAL } from "@angular/fire/compat/firestore";
import { USE_EMULATOR as AUTH_LOCAL } from "@angular/fire/compat/auth";
import { TranslatePipe } from "./adapters/pipes/translate.pipe";
import { NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import { HttpClientModule, HTTP_INTERCEPTORS } from "@angular/common/http";
import { AngularFireModule } from "@angular/fire/compat";
import { AngularFireAuthModule } from "@angular/fire/compat/auth";
import { AngularFirestoreModule } from "@angular/fire/compat/firestore";
import { AngularFireStorageModule } from "@angular/fire/compat/storage";

import { environment } from "../environments/environment";
import { AppComponent } from "./app.component";
import { AppRoutingModule } from "./app-routing.module";
import { AuthInterceptor } from "./adapters/http/auth.interceptor";
import { ErrorInterceptor } from "./adapters/http/error.interceptor";
import { NotificationComponent } from "./adapters/components/notification/notification.component";
import { LayoutModule } from "./adapters/components/layout/layout.module";

@NgModule({
  declarations: [AppComponent, NotificationComponent],
  imports: [
    BrowserModule,
    TranslatePipe,
    BrowserAnimationsModule,
    HttpClientModule,
    AppRoutingModule,
    AngularFireModule.initializeApp(environment.firebase),
    AngularFireAuthModule,
    AngularFirestoreModule,
    AngularFireStorageModule,
    LayoutModule,
  ],
  providers: [
    ...(environment.firebase.projectId.startsWith("demo-") ? [
      { provide: AUTH_LOCAL, useValue: ["http://127.0.0.1:9099"] },
      { provide: FIRESTORE_LOCAL, useValue: ["127.0.0.1", 8080] },
      { provide: STORAGE_LOCAL, useValue: ["127.0.0.1", 9199] },
    ] : []),
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ErrorInterceptor,
      multi: true,
    },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
