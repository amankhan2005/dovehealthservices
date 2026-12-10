import { AuditLog } from "../models/index.js";

export function requestMeta(req) {
  return {
    ip: String(req?.ip || "").slice(0, 64),
    userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 300),
  };
}

// Never throws: an audit failure must not break the request, but it is logged.
export async function audit(req, action, { targetType = "", targetId = "", details = {}, actor } = {}) {
  const user = actor || req?.admin;
  try {
    await AuditLog.create({
      action,
      actor: user?._id || null,
      actorEmail: user?.email || "",
      targetType,
      targetId: targetId ? String(targetId) : "",
      details,
      ...requestMeta(req),
    });
  } catch (err) {
    console.error("[survey] audit write failed:", action, err.message);
  }
}
