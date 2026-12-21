import { Component, inject, Input, OnInit } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { TranslatePipe } from "../../pipes/translate.pipe";
import { TranslationService } from "../../../application/services/translation.service";
import { Invitation, InvitationService } from "../../services/invitation.service";

@Component({
  selector: "app-share-invite",
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: "./share-invite.component.html",
  styles: [":host{display:grid;gap:12px;padding-bottom:18px;margin-bottom:16px;border-bottom:1px solid #ddd}strong{font-size:1.55rem;letter-spacing:.13em;color:#493ba2;user-select:all}div{display:flex;flex-wrap:wrap;gap:8px}button{flex:1;padding:8px;font-size:.88rem}small{overflow-wrap:anywhere}"]
})
export class ShareInviteComponent implements OnInit {
  @Input({ required: true }) groupId!: string;
  private api = inject(InvitationService);
  private language = inject(TranslationService);
  invite: Invitation | null = null;
  busy = false;
  failed = false;
  copied = false;
  readonly canShare = typeof navigator.share === "function";

  get url() { return location.origin + "/unirse/" + this.invite?.code; }
  get expiry() { return new Date(this.invite!.expiresAt).toLocaleString(this.language.currentLang); }

  ngOnInit() { this.manage("GET"); }

  async manage(method: "GET" | "POST" | "DELETE") {
    if (this.busy) return;
    if (this.invite && method !== "GET" && !confirm(this.language.translate("inviteWarn"))) return;
    this.busy = true;
    this.failed = this.copied = false;
    try {
      this.invite = await firstValueFrom(this.api.manage(this.groupId, method));
    } catch { this.failed = true; }
    finally { this.busy = false; }
  }

  async copy(text: string, share = false) {
    this.failed = this.copied = false;
    try {
      if (share) await navigator.share({ title: "INVFriend", url: text });
      else {
        await navigator.clipboard.writeText(text);
        this.copied = true;
      }
    } catch (e) { this.failed = (e as Error).name !== "AbortError"; }
  }
}
