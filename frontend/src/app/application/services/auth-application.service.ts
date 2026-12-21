import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable, filter, of, throwError, from } from "rxjs";
import { tap, catchError, switchMap, map } from "rxjs/operators";
import { AngularFireAuth } from "@angular/fire/compat/auth";
import { AngularFirestore } from "@angular/fire/compat/firestore";
import firebase from "firebase/compat/app";

import { User } from "../../domain/models/user.model";
import {
  RegisterRequestDTO,
  LoginRequestDTO,
  UpdateProfileDTO,
  StoredAuthState,
  INITIAL_AUTH_STATE,
} from "../../application/dto/auth.dto";
import {
  AuthError,
  InvalidCredentialsError,
  UserAlreadyExistsError,
  NetworkError,
  InvalidTokenError,
  ValidationError,
  AUTH_ERROR_CODES,
} from "../../domain/errors/auth-errors";
import { StorageError } from "../../domain/errors/storage-errors";
import { StorageService } from "../../adapters/services/storage.service";

/**
 * Application service for authentication state management
 * Uses Firebase Auth SDK directly for authentication
 */
@Injectable({
  providedIn: "root",
})
export class AuthApplicationService {
  restoreFailed = false;
  private readonly googleProvider = new firebase.auth.GoogleAuthProvider();
  private readonly authStateSubject = new BehaviorSubject<StoredAuthState | undefined>(
    undefined,
  );

  /** Observable of the current authentication state */
  readonly authState$ = this.authStateSubject.asObservable().pipe(
    filter((state): state is StoredAuthState => state !== undefined),
  );

  /** Observable of the current user (null if not authenticated) */
  readonly currentUser$: Observable<User | null>;

  constructor(
    private readonly afAuth: AngularFireAuth,
    private readonly firestore: AngularFirestore,
    private readonly storageService: StorageService,
  ) {
    // Initialize currentUser$ observable
    this.currentUser$ = this.authState$.pipe(map((state) => state.user));

    // Listen to Firebase auth state changes
    let firstEvent = true;
    this.afAuth.authState.subscribe(async (firebaseUser) => {
      const restored = firstEvent;
      firstEvent = false;
      if (firebaseUser) {
        let token: string;
        try {
          token = await firebaseUser.getIdToken();
        } catch {
          this.restoreFailed = true;
          this.updateAuthState(INITIAL_AUTH_STATE);
          return;
        }
        if (firebaseUser !== await this.afAuth.currentUser) return;
        if (restored && firebaseUser.photoURL) {
          // Existing accounts may predate the public profile photo field.
          void this.ensureUserInFirestore(firebaseUser).catch(() => {
            console.warn("Profile sync deferred until the next sign-in");
          });
        }
        const user = this.mapFirebaseUser(firebaseUser);
        this.updateAuthState({
          user,
          accessToken: token,
          refreshToken: firebaseUser.refreshToken,
          expiresAt: Date.now() + 3600 * 1000, // 1 hour
        });
      } else {
        this.updateAuthState(INITIAL_AUTH_STATE);
      }
    });
  }

  /**
   * Check if user is currently authenticated
   */
  get isAuthenticated(): boolean {
    return !!(this.authStateSubject.value ?? INITIAL_AUTH_STATE).accessToken;
  }

  /**
   * Get current access token
   */
  get accessToken(): string | null {
    return (this.authStateSubject.value ?? INITIAL_AUTH_STATE).accessToken;
  }

  /**
   * Get current user
   */
  get currentUser(): User | null {
    return (this.authStateSubject.value ?? INITIAL_AUTH_STATE).user;
  }

  /**
   * Register a new user
   */
  register(data: RegisterRequestDTO): Observable<User> {
    return from(
      this.afAuth.createUserWithEmailAndPassword(data.email, data.password),
    ).pipe(
      switchMap(async (credential) => {
        if (credential.user) {
          // Update display name
          await credential.user.updateProfile({ displayName: data.name });
          // Force refresh to get updated profile
          await credential.user.reload();

          // Save user profile to Firestore for name lookup
          await this.firestore.collection("users").doc(credential.user.uid).set(
            {
              id: credential.user.uid,
              email: data.email,
              name: data.name,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            { merge: true },
          );

          // Update auth state immediately to avoid race condition with navigation
          const token = await credential.user.getIdToken();
          const user = this.mapFirebaseUser(credential.user);
          this.updateAuthState({
            user,
            accessToken: token,
            refreshToken: credential.user.refreshToken,
            expiresAt: Date.now() + 3600 * 1000, // 1 hour
          });

          return user;
        }
        throw new Error("No user returned");
      }),
      catchError((error) => this.handleFirebaseError(error)),
    );
  }

  /**
   * Login with email and password
   */
  login(data: LoginRequestDTO): Observable<User> {
    return from(
      this.afAuth.signInWithEmailAndPassword(data.email, data.password),
    ).pipe(
      switchMap(async (credential) => {
        if (credential.user) {
          // Ensure user exists in Firestore (for existing users)
          await this.ensureUserInFirestore(credential.user);

          // Update auth state immediately to avoid race condition with navigation
          const token = await credential.user.getIdToken();
          const user = this.mapFirebaseUser(credential.user);
          this.updateAuthState({
            user,
            accessToken: token,
            refreshToken: credential.user.refreshToken,
            expiresAt: Date.now() + 3600 * 1000, // 1 hour
          });

          return user;
        }
        throw new Error("No user returned");
      }),
      catchError((error) => this.handleFirebaseError(error)),
    );
  }

  /**
   * Login with Google OAuth
   */
  loginWithGoogle(_googleToken?: string): Observable<User> {
    return from(this.afAuth.signInWithPopup(this.googleProvider)).pipe(
      switchMap(async (credential) => {
        if (credential.user) {
          // Ensure user exists in Firestore
          await this.ensureUserInFirestore(credential.user);

          // Update auth state immediately to avoid race condition with navigation
          const token = await credential.user.getIdToken();
          const user = this.mapFirebaseUser(credential.user);
          this.updateAuthState({
            user,
            accessToken: token,
            refreshToken: credential.user.refreshToken,
            expiresAt: Date.now() + 3600 * 1000, // 1 hour
          });

          return user;
        }
        throw new Error("No user returned");
      }),
      catchError((error) => this.handleFirebaseError(error)),
    );
  }

  /**
   * Ensure user profile exists in Firestore
   */
  private async ensureUserInFirestore(user: firebase.User): Promise<void> {
    const userDoc = await this.firestore
      .collection("users")
      .doc(user.uid)
      .get()
      .toPromise();

    if (userDoc?.exists && user.photoURL && userDoc.get("photoUrl") === undefined) {
      // Preserve custom photos and explicit removals (null).
      await userDoc.ref.firestore.runTransaction(async tx => {
        const profile = await tx.get(userDoc.ref);
        if (profile.exists && profile.get("photoUrl") === undefined) {
          tx.update(userDoc.ref, { photoUrl: user.photoURL });
        }
      });
    }
    if (!userDoc?.exists) {
      await this.firestore
        .collection("users")
        .doc(user.uid)
        .set(
          {
            id: user.uid,
            email: user.email,
            photoUrl: user.photoURL || null,
            name: user.displayName || user.email?.split("@")[0] || "User",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
    }
  }

  /**
   * Logout current user
   */
  logout(): Observable<void> {
    return from(this.afAuth.signOut()).pipe(
      tap(() => this.updateAuthState(INITIAL_AUTH_STATE)),
      catchError(() => {
        this.updateAuthState(INITIAL_AUTH_STATE);
        return of(undefined);
      }),
    );
  }

  /**
   * Refresh the access token if needed
   */
  refreshTokenIfNeeded(): Observable<string> {
    return from(this.afAuth.currentUser).pipe(
      switchMap((user) => {
        if (!user) {
          return throwError(
            () => new InvalidTokenError("No user authenticated"),
          );
        }
        return from(user.getIdToken(true));
      }),
      tap((token) => {
        const state = (this.authStateSubject.value ?? INITIAL_AUTH_STATE);
        this.updateAuthState({
          ...state,
          accessToken: token,
          expiresAt: Date.now() + 3600 * 1000,
        });
      }),
    );
  }

  /**
   * Initialize auth state (called on app startup)
   */
  initializeFromStorage(): void {
    // Firebase handles persistence automatically
  }

  /**
   * Update user profile (name and/or photo)
   * @param data - Profile update data with optional name and photoFile
   * @returns Observable<User> - Updated user data
   * @throws ValidationError if name is invalid
   * @throws StorageError if photo upload fails
   */
  updateProfile(data: UpdateProfileDTO): Observable<User> {
    return from(this.afAuth.currentUser).pipe(
      switchMap((firebaseUser) => {
        if (!firebaseUser) {
          return throwError(() => new Error("Not authenticated"));
        }

        // Validate name if provided
        if (data.name !== undefined) {
          if (data.name.length < 2 || data.name.length > 50) {
            return throwError(
              () => new ValidationError("Name must be 2-50 characters"),
            );
          }
        }

        // Upload photo if provided
        const photoUpload$: Observable<string | undefined> = data.photoFile
          ? this.uploadProfilePhoto(firebaseUser.uid, data.photoFile)
          : of(undefined as string | undefined);

        return photoUpload$.pipe(
          switchMap((photoUrl: string | undefined) =>
            this.performProfileUpdate(firebaseUser, data.name, photoUrl),
          ),
        );
      }),
    );
  }

  /**
   * Upload profile photo to Firebase Storage
   */
  private uploadProfilePhoto(userId: string, file: File): Observable<string> {
    const validation = this.storageService.validateFile(file, {
      maxSizeBytes: 2 * 1024 * 1024,
      allowedTypes: ["image/jpeg", "image/png", "image/webp"],
    });

    if (!validation.valid) {
      return throwError(
        () => new StorageError(validation.error!, "VALIDATION_FAILED"),
      );
    }

    const ext = file.name.split(".").pop() || "jpg";
    const path = `users/${userId}/profile.${ext}`;
    return this.storageService.uploadFile(file, path).pipe(map(url => {
      const photo = new URL(url);
      photo.searchParams.set("v", String(Date.now()));
      return photo.href;
    }));
  }

  /**
   * Perform the actual profile update on Firebase Auth and Firestore
   */
  private performProfileUpdate(
    user: firebase.User,
    name?: string,
    photoUrl?: string,
  ): Observable<User> {
    const updates: { displayName?: string; photoURL?: string } = {};
    const firestoreUpdates: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };

    if (name !== undefined) {
      updates.displayName = name;
      firestoreUpdates["name"] = name;
    }

    if (photoUrl !== undefined) {
      updates.photoURL = photoUrl;
      firestoreUpdates["photoUrl"] = photoUrl;
    }

    return from(user.updateProfile(updates)).pipe(
      switchMap(() =>
        this.firestore
          .collection("users")
          .doc(user.uid)
          .update(firestoreUpdates),
      ),
      switchMap(() => from(user.reload())),
      map(() => {
        const updatedUser = this.mapFirebaseUser(user);
        // Update local state
        this.updateAuthState({
          ...(this.authStateSubject.value ?? INITIAL_AUTH_STATE),
          user: updatedUser,
        });
        return updatedUser;
      }),
    );
  }

  /**
   * Map Firebase user to domain User model
   */
  private mapFirebaseUser(firebaseUser: firebase.User): User {
    const createdAt = firebaseUser.metadata.creationTime
      ? new Date(firebaseUser.metadata.creationTime).getTime()
      : Date.now();
    return {
      id: firebaseUser.uid,
      email: firebaseUser.email || "",
      name: firebaseUser.displayName || "User",
      photoUrl: firebaseUser.photoURL || null,
      createdAt,
      updatedAt: createdAt,
    };
  }

  /**
   * Update auth state
   */
  private updateAuthState(state: StoredAuthState): void {
    if (state.user) this.restoreFailed = false;
    this.authStateSubject.next(state);
  }

  /**
   * Handle Firebase Auth errors
   */
  private handleFirebaseError(error: unknown): Observable<never> {
    const firebaseError = error as { code?: string; message?: string };

    switch (firebaseError.code) {
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return throwError(
          () => new InvalidCredentialsError("Invalid email or password"),
        );
      case "auth/email-already-in-use":
        return throwError(
          () => new UserAlreadyExistsError(firebaseError.message || "Email"),
        );
      case "auth/weak-password":
        return throwError(
          () =>
            new AuthError(
              "Password should be at least 6 characters",
              AUTH_ERROR_CODES.WEAK_PASSWORD,
            ),
        );
      case "auth/invalid-email":
        return throwError(
          () =>
            new AuthError(
              "Invalid email format",
              AUTH_ERROR_CODES.INVALID_EMAIL,
            ),
        );
      case "auth/network-request-failed":
        return throwError(() => new NetworkError("Network error occurred"));
      case "auth/popup-closed-by-user":
        return throwError(
          () => new AuthError("Sign-in cancelled", "POPUP_CLOSED"),
        );
      default:
        return throwError(
          () =>
            new AuthError(
              firebaseError.message || "Authentication failed",
              "UNKNOWN_ERROR",
            ),
        );
    }
  }
}
