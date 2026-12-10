import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { AdminSession, AdminUser } from "../models/index.js";
import { can, isSuperAdmin, permissionsFor } from "../lib/permissions.js";

const TOUCH_EVERY_MS = 60_000;

// Verifies the bearer token, the matching server-side session and the user.
export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ ok: false, message: "Please sign in." });
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, {
        algorithms: ["HS256"],
        audience: "dove-survey-admin",
        issuer: "dove-survey",
      });
    } catch {
      return res.status(401).json({ ok: false, message: "Your session has expired. Please sign in again." });
    }

    const session = await AdminSession.findOne({ tokenId: payload.jti, user: payload.sub });
    const now = Date.now();
    const idleLimit = config.sessionIdleMinutes * 60_000;
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= now ||
      now - session.lastSeenAt.getTime() > idleLimit
    ) {
      return res.status(401).json({ ok: false, message: "Your session has expired. Please sign in again." });
    }

    const user = await AdminUser.findById(payload.sub);
    // Only active Super Admins; accounts with a retired role are refused even with a live session.
    if (!user || !user.active || !isSuperAdmin(user)) {
      return res.status(401).json({ ok: false, message: "This account is not active." });
    }

    if (now - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
      await AdminSession.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
    }

    req.admin = user;
    req.adminSession = session;
    req.permissions = permissionsFor(user);
    return next();
  } catch (err) {
    return next(err);
  }
}

// Until a temporary password is replaced, only account endpoints are reachable.
export function requirePasswordCurrent(req, res, next) {
  if (req.admin?.mustChangePassword) {
    return res.status(403).json({
      ok: false,
      code: "PASSWORD_CHANGE_REQUIRED",
      message: "Please set a new password before continuing.",
    });
  }
  return next();
}

export function requirePermission(...permissions) {
  return (req, res, next) => {
    const missing = permissions.filter((p) => !can(req.admin, p));
    if (missing.length) {
      return res.status(403).json({ ok: false, message: "You do not have permission to do this." });
    }
    return next();
  };
}
