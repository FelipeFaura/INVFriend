import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { TranslatePipe } from "../../pipes/translate.pipe";
import { InvitationService } from "../../services/invitation.service";
import { AuthApplicationService } from "../../../application/services/auth-application.service";

@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink],
  templateUrl: "./join.component.html",
  styles: [":host{display:grid;place-items:center;min-height:100dvh;background:linear-gradient(135deg,#667eea,#764ba2);padding:16px}article{width:min(100%,400px);display:grid;gap:18px;padding:24px;text-align:center;overflow-wrap:anywhere}img{margin:auto;border-radius:20px}"]
})
export class JoinComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthApplicationService);
  private api = inject(InvitationService);
  private code = this.route.snapshot.params["code"].toUpperCase();
  name = "";
  busy = true;
  signedIn = false;
  error: "inviteInvalid" | "inviteLimit" | "inviteError" | null = null;

  async ngOnInit() {
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(this.code)) {
      this.error = "inviteInvalid";
      this.busy = false;
      return;
    }
    try {
      const [preview, session] = await Promise.all([
        firstValueFrom(this.api.preview(this.code)), firstValueFrom(this.auth.authState$)
      ]);
      this.name = preview.name;
      this.signedIn = !!session.user;
      this.busy = false;
      if (this.signedIn && sessionStorage.getItem("pendingJoin") === this.code) {
        sessionStorage.removeItem("pendingJoin");
        await this.join();
      }
    } catch (e) { this.fail(e); }
  }

  async join() {
    if (this.busy) return;
    const target = "/unirse/" + this.code;
    if (!this.signedIn) {
      sessionStorage.setItem("pendingJoin", this.code);
      await this.router.navigate(["/login"], { queryParams: { returnUrl: target } });
      return;
    }
    this.busy = true;
    try {
      const result = await firstValueFrom(this.api.join(this.code));
      await this.router.navigate(["/groups", result.groupId], { replaceUrl: true });
    } catch (e) { this.fail(e); }
  }

  private fail(e: unknown) {
    this.busy = false;
    const status = (e as {status?: number}).status;
    this.error = status === 429 ? "inviteLimit" :
      status === 400 || status === 410 ? "inviteInvalid" : "inviteError";
  }
}
