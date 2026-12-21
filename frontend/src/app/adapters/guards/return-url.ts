import { Router } from "@angular/router";

export function returnUrl(router: Router): string {
  const target = router.parseUrl(router.url).queryParams["returnUrl"];
  return typeof target === "string" && !target.includes("\\") && /^\/(groups|dashboard|profile|unirse)(?:[/?#]|$)/.test(target)
    ? target : "/";
}
