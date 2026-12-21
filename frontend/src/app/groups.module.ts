/**
 * Groups Module
 * Feature module for group management functionality
 */
import { ShareInviteComponent } from "./adapters/components/share-invite/share-invite.component";
import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { ReactiveFormsModule, FormsModule } from "@angular/forms";

import { GroupListComponent } from "./adapters/components/group-list/group-list.component";
import { GroupCreateComponent } from "./adapters/components/group-create/group-create.component";
import { GroupDetailComponent } from "./adapters/components/group-detail/group-detail.component";
import { RaffleTriggerComponent } from "./adapters/components/raffle-trigger/raffle-trigger.component";
import { SecretSantaRevealComponent } from "./adapters/components/secret-santa-reveal/secret-santa-reveal.component";
import { GroupStatusComponent } from "./adapters/components/group-status/group-status.component";
import { WishListComponent } from "./adapters/components/wish-list/wish-list.component";
import { AssignmentWishesComponent } from "./adapters/components/assignment-wishes/assignment-wishes.component";
import { TranslatePipe } from "./adapters/pipes/translate.pipe";

const routes: Routes = [
  { path: "", component: GroupListComponent },
  { path: "create", component: GroupCreateComponent },
  { path: ":id/assignment/:userId/wishes", component: AssignmentWishesComponent },
  { path: ":id", component: GroupDetailComponent },
];

@NgModule({
  declarations: [
    GroupListComponent,
    GroupCreateComponent,
    GroupDetailComponent,
    RaffleTriggerComponent,
    SecretSantaRevealComponent,
    GroupStatusComponent,
    WishListComponent,
    AssignmentWishesComponent,
  ],
  imports: [
    CommonModule,
    ShareInviteComponent,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes),
    TranslatePipe,
  ],
  exports: [
    GroupListComponent,
    GroupCreateComponent,
    GroupDetailComponent,
    RaffleTriggerComponent,
    SecretSantaRevealComponent,
    GroupStatusComponent,
    WishListComponent,
    AssignmentWishesComponent,
  ],
})
export class GroupsModule {}
