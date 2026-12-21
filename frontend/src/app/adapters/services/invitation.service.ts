import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../../environments/environment";

export interface Invitation { code: string; expiresAt: number }

@Injectable({ providedIn: "root" })
export class InvitationService {
  private http = inject(HttpClient);
  private base = environment.apiUrl + "/invitations";

  manage(id: string, method: "GET" | "POST" | "DELETE") {
    return this.http.request<Invitation | null>(method, this.base + "/group/" + encodeURIComponent(id));
  }

  preview(code: string) {
    return this.http.get<{name: string}>(this.base + "/preview/" + code);
  }

  join(code: string) {
    return this.http.post<{groupId: string}>(this.base + "/join/" + code, {});
  }
}
