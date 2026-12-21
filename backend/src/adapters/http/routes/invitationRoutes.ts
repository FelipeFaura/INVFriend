import { Router, Response } from "express";
import { randomInt, createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../../config/firebase.config";
import { authMiddleware, AuthenticatedRequest } from "../middleware/authMiddleware";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const lifetime = 7 * 86400000;
const invitations = db.collection("invitations");
const active = db.collection("groupInvitations");

type Operation = (req: AuthenticatedRequest) => Promise<unknown>;
class InviteError extends Error {
  constructor(readonly status: number) { super(); }
}

function handle(operation: Operation) {
  return async (req: AuthenticatedRequest, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      res.json(await operation(req));
    } catch (error) {
      const status = error instanceof InviteError ? error.status : 500;
      if (status === 500) console.error("Invitation operation failed", error);
      res.status(status).json({ error: "INVITATION_UNAVAILABLE" });
    }
  };
}

// A shared counter per caller works across Cloud Function instances.
async function limit(key: string) {
  const ref = db.collection("inviteLimits").doc(createHash("sha256").update(key).digest("hex"));
  await db.runTransaction(async tx => {
    const data = (await tx.get(ref)).data();
    const now = Date.now();
    if (!data || data.until <= now) tx.set(ref, { until: now + 60000, count: 1 });
    else if (data.count >= 30) throw new InviteError(429);
    else tx.update(ref, { count: FieldValue.increment(1) });
  });
}

function manage(action: "read" | "rotate" | "disable"): Operation {
  return async req => {
    const groupId = req.params.id;
    if (!/^[a-zA-Z0-9_-]+$/.test(groupId)) throw new InviteError(400);
    const ref = active.doc(groupId);
    return db.runTransaction(async tx => {
      const group = (await tx.get(db.collection("groups").doc(groupId))).data();
      if (!group || group.adminId !== req.user!.uid) throw new InviteError(403);
      const current = (await tx.get(ref)).data();
      if (action === "read") {
        return current && current.expiresAt > Date.now() && group.raffleStatus === "pending"
          ? current : null;
      }
      if (action === "disable") {
        if (current) tx.delete(invitations.doc(current.code));
        tx.delete(ref);
        return null;
      }
      if (group.raffleStatus !== "pending") throw new InviteError(409);
      const code = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join("");
      const expiresAt = Date.now() + lifetime;
      if (current) tx.delete(invitations.doc(current.code));
      tx.create(invitations.doc(code), { groupId, expiresAt });
      tx.set(ref, { code, expiresAt });
      return { code, expiresAt };
    });
  };
}

function resolve(join: boolean): Operation {
  return async req => {
    const code = req.params.code;
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) throw new InviteError(400);
    await limit(join ? "user:" + req.user!.uid : "ip:" + req.ip);
    return db.runTransaction(async tx => {
      const invite = (await tx.get(invitations.doc(code))).data();
      if (!invite || invite.expiresAt <= Date.now()) throw new InviteError(410);
      const ref = db.collection("groups").doc(invite.groupId);
      const group = (await tx.get(ref)).data();
      if (!group || group.raffleStatus !== "pending") throw new InviteError(410);
      if (!join) return { name: group.name };
      const uid = req.user!.uid;
      if (!group.members.includes(uid)) {
        tx.update(ref, {
          members: FieldValue.arrayUnion(uid),
          pendingMembers: FieldValue.arrayRemove(uid),
          updatedAt: Date.now(),
        });
      }
      return { groupId: ref.id };
    });
  };
}

export const invitationRoutes = Router();
invitationRoutes.get("/preview/:code", handle(resolve(false)));
invitationRoutes.use(authMiddleware);
invitationRoutes.post("/join/:code", handle(resolve(true)));
invitationRoutes.get("/group/:id", handle(manage("read")));
invitationRoutes.post("/group/:id", handle(manage("rotate")));
invitationRoutes.delete("/group/:id", handle(manage("disable")));
