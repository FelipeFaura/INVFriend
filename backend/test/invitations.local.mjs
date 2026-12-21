// Run only against the isolated demo-invfriend emulators.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import admin from "firebase-admin";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
const app = admin.initializeApp({ projectId: "demo-invfriend" });
const db = app.firestore();

async function account(name) {
  const password = randomUUID();
  const email = randomUUID() + "@example.test";
  const response = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-invfriend", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  assert.equal(response.status, 200);
  const { localId: id, idToken: token } = await response.json();
  await db.collection("users").doc(id).set({ name, email, photoUrl: null, createdAt: Date.now(), updatedAt: Date.now() });
  return { id, token, email, password };
}

async function api(user, route, method = "GET", data, expected = 200) {
  const response = await fetch("http://127.0.0.1:3100/api/" + route, {
    method, headers: { "Content-Type": "application/json", ...(user && { Authorization: "Bearer " + user.token }) },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  assert.equal(response.status, expected, route + " " + JSON.stringify(result));
  return result;
}

try {
  const [owner, guest, other] = await Promise.all(["Ana", "Luis", "Mar"].map(account));
  const { id } = await api(owner, "groups", "POST", { name: "Prueba local", currency: "EUR", budgetLimit: 25 }, 201);
  const manage = "invitations/group/" + id;
  const preview = "invitations/preview/";
  const join = "invitations/join/";
  await api(guest, manage, "POST", {}, 403);
  const first = await api(owner, manage, "POST");
  assert.deepEqual(await api(null, preview + first.code), { name: "Prueba local" });
  await api(null, join + first.code, "POST", {}, 401);
  const second = await api(owner, manage, "POST");
  await api(null, preview + first.code, "GET", undefined, 410);
  await api(owner, manage, "DELETE");
  await api(guest, join + second.code, "POST", {}, 410);
  const expired = await api(owner, manage, "POST");
  await db.collection("invitations").doc(expired.code).update({expiresAt: 0});
  await api(guest, join + expired.code, "POST", {}, 410);
  const { code } = await api(owner, manage, "POST");
  const group = "groups/" + id;
  await api(owner, group + "/members/invite", "POST", { email: guest.email });
  await Promise.all([guest, guest, other].map(user => api(user, join + code, "POST")));
  const profile = db.collection("users").doc(guest.id);
  const { initializeApp } = await import("firebase/app");
  const { connectAuthEmulator, getAuth, signInWithEmailAndPassword, updateProfile } = await import("firebase/auth");
  const { connectStorageEmulator, getStorage, ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
  const { readFile } = await import("node:fs/promises");
  const client = initializeApp({ projectId: "demo-invfriend", apiKey: "demo-invfriend", storageBucket: "demo-invfriend.appspot.com" });
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  const storage = getStorage(client);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  const { user } = await signInWithEmailAndPassword(auth, guest.email, guest.password);
  const photo = ref(storage, "users/" + user.uid + "/profile.png");
  const bytes = await readFile(new URL("../../frontend/src/assets/logo.png", import.meta.url));
  await uploadBytes(photo, bytes, { contentType: "image/png" });
  const photoUrl = await getDownloadURL(photo);
  await updateProfile(user, { photoURL: photoUrl });
  await profile.update({ photoUrl });
  const details = await api(owner, group);
  assert.equal(details.members.length, 3);
  assert.deepEqual(details.pendingMembers, []);
  assert.equal(details.currency, "EUR");
  const visible = details.memberDetails.find(m => m.id === guest.id).photoUrl;
  assert.equal(visible, photoUrl);
  assert.deepEqual(Buffer.from(await (await fetch(visible)).arrayBuffer()), bytes);
  await auth.signOut();
  await api(owner, group + "/raffle", "POST", {});
  await api(null, preview + code, "GET", undefined, 410);
  await api(owner, manage, "POST", {}, 409);
  assert.equal((await api(owner, group)).raffleStatus, "completed");
  console.log("OK: permissions, preview, renewal, revocation, expiry, email, concurrent joins, photos and raffle");
  const demo = await api(owner, "groups", "POST", { name: "Amigos de invierno", budgetLimit: 20 }, 201);
  console.log("Local demo code:", (await api(owner, "invitations/group/" + demo.id, "POST")).code);
} finally {
  await app.delete();
}
