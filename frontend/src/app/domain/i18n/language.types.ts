export type Language = 'en' | 'es';

export interface ITranslationDictionary {
  // Auth - Login
  loginWelcomeBack: string;
  loginSubtitle: string;
  loginEmailLabel: string;
  loginEmailRequired: string;
  loginEmailInvalid: string;
  loginPasswordLabel: string;
  loginPasswordRequired: string;
  loginPasswordMinLength: string;
  loginSigningIn: string;
  loginSignIn: string;
  loginOr: string;
  loginContinueWithGoogle: string;
  loginNoAccount: string;
  loginCreateOne: string;

  // Auth - Register
  registerCreateAccount: string;
  registerSubtitle: string;
  registerFullNameLabel: string;
  registerNameRequired: string;
  registerNameMinLength: string;
  registerEmailLabel: string;
  registerEmailRequired: string;
  registerEmailInvalid: string;
  registerPasswordLabel: string;
  registerPasswordRequired: string;
  registerPasswordMinLength: string;
  registerConfirmPasswordLabel: string;
  registerPasswordMismatch: string;
  registerCreatingAccount: string;
  registerContinueWithGoogle: string;
  registerAlreadyHaveAccount: string;
  registerSignIn: string;

  // Navigation / Layout
  navDashboard: string;
  navGroups: string;
  navProfile: string;
  navLogout: string;

  // Dashboard
  dashboardWelcome: string;
  dashboardHello: string;
  dashboardLoadingAssignments: string;
  dashboardAssignmentsTitle: string;
  dashboardBudget: string;
  dashboardLoading: string;
  dashboardNoAssignments: string;
  dashboardNoAssignmentsDesc: string;

  // Group List
  groupListTitle: string;
  groupListCreate: string;
  groupListSearchPlaceholder: string;
  groupListLoading: string;
  groupListNoGroups: string;
  groupListNoGroupsDesc: string;
  groupListCreateFirst: string;
  groupListTryAgain: string;
  groupListPendingInvitations: string;
  groupListPending: string;
  groupListInvitedDescription: string;
  groupListReject: string;
  groupListAccept: string;
  groupListRejecting: string;
  groupListAccepting: string;

  // Group Detail
  groupDetailBack: string;
  groupDetailLoading: string;
  groupDetailMember: string;
  groupDetailMembers: string;
  groupDetailRaffleComplete: string;
  groupDetailRafflePending: string;
  groupDetailInvitationPending: string;
  groupDetailInvitedToJoin: string;
  groupDetailInvitationDesc: string;
  groupDetailRejectInvitation: string;
  groupDetailAcceptInvitation: string;
  groupDetailRejecting: string;
  groupDetailAccepting: string;
  groupDetailBackToGroups: string;

  // Group Create
  groupCreateTitle: string;
  groupCreateBack: string;
  groupCreateNameLabel: string;
  groupCreateNameRequired: string;
  groupCreateNameMinLength: string;
  groupCreateNameMaxLength: string;
  groupCreateDescriptionLabel: string;
  groupCreateDescriptionOptional: string;
  groupCreateDescriptionMaxLength: string;
  groupCreateBudgetLabel: string;
  groupCreateBudgetRequired: string;
  groupCreateBudgetMin: string;
  groupCreateSubmitting: string;
  groupCreateSubmit: string;
  groupCreateCancel: string;

  // Wish List
  wishListTitle: string;
  wishListAddWish: string;
  wishListLoading: string;
  wishListNoWishes: string;
  wishListNoWishesDesc: string;
  wishListRetry: string;

  // Profile
  profileTitle: string;
  profileBack: string;
  profileSaving: string;
  profileSave: string;
  profileChangePhoto: string;
  profileUploadPhoto: string;

  // Language selector
  langSelectorLabel: string;
  joinCode: string;
  joinNow: string;
  inviteTitle: string;
  inviteCode: string;
  inviteNew: string;
  inviteShare: string;
  inviteCopy: string;
  inviteLink: string;
  inviteCopied: string;
  inviteRenew: string;
  inviteOff: string;
  inviteWarn: string;
  inviteInfo: string;
  inviteError: string;
  inviteInvalid: string;
  inviteLimit: string;
  inviteLogin: string;
  inviteEmail: string;
  inviteRegistered: string;
  invitePreview: string;
  inviteTo: string;
  deleteGroup: string;
  youLabel: string;
  participants: string;
  inviteShort: string;
  createdLabel: string;
  leaveGroup: string;
  removeLabel: string;
  removeTitle: string;
  editTitle: string;
  noUndo: string;
  loseAccess: string;
  removeQuery: string;
  deleteQuery: string;
  leaveQuery: string;
  drawNow: string;
  drawMin: string;
  drawDone: string;
  drawConfirm: string;
  drawWarning: string;
  drawYes: string;
  drawWait: string;
  drawSuccess: string;
  drawCount: string;
  noResults: string;
  openGroups: string;
  createJoin: string;
  budgetLabel: string;
  currencyLabel: string;
  currencyUnset: string;
  displayName: string;
  nameLength: string;
  emailFixed: string;
  profileSaved: string;
  backGroup: string;
  giftIdeas: string;
  theirWishes: string;
  noGifts: string;
  assignmentTitle: string;
  assignmentFor: string;
  assignmentOpen: string;
  assignmentNone: string;
  assignmentMissing: string;
  assignmentLate: string;
  wishName: string;
  wishLink: string;
  wishCost: string;
  wishPriority: string;
  wishEdit: string;
  wishDelete: string;
  wishDeleteAsk: string;
  wishPrompt: string;
  wishDetails: string;
  nameMax: string;
  menuLabel: string;
  skipMain: string;
  groupExample: string;
  groupDescriptionHint: string;
  keepSecret: string;
  sessionRetry: string;
}
