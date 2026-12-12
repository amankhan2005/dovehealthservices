import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, BadgeCheck, Camera, ExternalLink, Lock, Pencil, Trash2, UserRound } from "lucide-react";
import { employeeApi, formatCalendarDate } from "../components/employee/employeeApi";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
// Same rule as the server (services/employeeProfiles.js); the server always re-checks.
const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|pub|company)\/[A-Za-z0-9\-_%.]{2,100}\/?(\?[^\s#]*)?$/;
const FIELDS = ["firstName", "lastName", "dateOfBirth", "designation", "about", "linkedinUrl"];

export const PROFILE_CSS = `
  .ep-avatar { display: grid; place-items: center; flex-shrink: 0; overflow: hidden; border-radius: 50%; background: var(--dh-sky-50); color: var(--dh-brand); font-weight: 700; letter-spacing: 0.02em; }
  .ep-avatar img { display: block; width: 100%; height: 100%; object-fit: cover; }

  .epp { display: grid; gap: 20px; }
  .epp-card { border: 1px solid var(--dh-line); border-radius: var(--dh-radius-lg); background: #fff; box-shadow: var(--dh-shadow-xs); }
  .epp-head { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; padding: clamp(20px, 3vw, 28px); border-bottom: 1px solid var(--dh-line); }
  .epp-head-text { flex: 1; min-width: 200px; }
  .epp-head-text h2 { margin: 0; font-size: 1.35rem; line-height: 1.3; color: var(--dh-ink); }
  .epp-head-text p { margin: 4px 0 0; font-size: 14.5px; color: var(--dh-ink-2); }
  .epp-verified { display: inline-flex; align-items: center; gap: 6px; margin-top: 10px; padding: 4px 10px; border-radius: 999px; background: var(--dh-success-50); font-size: 12.5px; font-weight: 600; color: var(--dh-success); overflow-wrap: anywhere; }
  .epp-verified svg { flex-shrink: 0; }
  .epp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 16px; border: 1px solid var(--dh-line-strong); border-radius: var(--dh-radius); background: #fff; font-family: var(--dh-font-sans); font-size: 14px; font-weight: 600; color: var(--dh-ink); cursor: pointer; transition: border-color 0.2s, background-color 0.2s; }
  .epp-btn:hover { border-color: var(--dh-ink); background: var(--dh-paper); }
  .epp-btn:disabled { opacity: 0.6; cursor: default; }
  .epp-btn--primary { border-color: var(--dh-brand); background: var(--dh-brand); color: #fff; }
  .epp-btn--primary:hover { border-color: var(--dh-ink); background: var(--dh-ink); }
  .epp-btn--danger { color: #9b1c14; }

  .epp-details { display: grid; grid-template-columns: minmax(0, 1fr); margin: 0; padding: 4px clamp(20px, 3vw, 28px) 12px; }
  @media (min-width: 720px) { .epp-details { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; } }
  .epp-details > div { padding: 14px 0; border-bottom: 1px solid var(--dh-line); }
  .epp-details > div.wide { grid-column: 1 / -1; border-bottom: 0; }
  .epp-details dt { font-size: 12.5px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--dh-muted); }
  .epp-details dd { margin: 4px 0 0; font-size: 15px; line-height: 1.6; color: var(--dh-ink); overflow-wrap: anywhere; white-space: pre-line; }
  .epp-details dd.empty { color: var(--dh-muted); font-style: italic; }
  .epp-details a { display: inline-flex; align-items: center; gap: 6px; color: var(--dh-brand); font-weight: 600; }

  .epp-form { padding: clamp(20px, 3vw, 28px); }
  .epp-photo { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 20px; padding-bottom: 22px; margin-bottom: 22px; border-bottom: 1px solid var(--dh-line); }
  .epp-photo-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .epp-photo-hint { flex-basis: 100%; margin: 0; font-size: 13px; color: var(--dh-muted); }
  .epp-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
  @media (min-width: 720px) { .epp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .epp-grid .wide { grid-column: 1 / -1; } }
  .epp-grid .dh-input { min-height: 46px; }
  .epp-grid textarea.dh-input { min-height: 120px; }
  .epp-grid .dh-input[aria-invalid="true"] { border-color: var(--dh-crisis); }
  .epp-grid .dh-input[readonly] { background: var(--dh-paper); color: var(--dh-ink-2); cursor: not-allowed; }
  .epp-help { margin: 0; font-size: 12.5px; color: var(--dh-muted); }
  .epp-help--row { display: flex; justify-content: space-between; gap: 12px; }
  .epp-err { display: flex; align-items: flex-start; gap: 6px; margin: 0; font-size: 13px; font-weight: 500; line-height: 1.45; color: var(--dh-crisis); }
  .epp-err svg { flex-shrink: 0; margin-top: 2px; }
  .epp-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--dh-line); }
  .epp-alert { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 18px; padding: 12px 14px; border-radius: var(--dh-radius); background: var(--dh-crisis-50); font-size: 14px; color: #9b1c14; }
  .epp-alert svg { flex-shrink: 0; margin-top: 2px; }
  .epp-loading { padding: 28px; font-size: 15px; color: var(--dh-muted); }
`;

function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** The employee's photo, or their initials when there is none (or it fails to load). */
export function Avatar({ name, src, size = 36 }) {
  const [failed, setFailed] = useState(null);
  const showImg = src && failed !== src;
  const initials = initialsOf(name);
  return (
    <span className="ep-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden="true">
      {showImg ? (
        <img src={src} alt="" width={size} height={size} onError={() => setFailed(src)} />
      ) : initials ? (
        initials
      ) : (
        <UserRound size={Math.round(size * 0.55)} />
      )}
    </span>
  );
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function validate(v) {
  const e = {};
  if (!v.firstName.trim()) e.firstName = "Enter your first name.";
  else if (!NAME_RE.test(v.firstName.trim())) e.firstName = "Use letters, spaces, apostrophes, hyphens or periods.";
  if (!v.lastName.trim()) e.lastName = "Enter your last name.";
  else if (!NAME_RE.test(v.lastName.trim())) e.lastName = "Use letters, spaces, apostrophes, hyphens or periods.";
  if (v.dateOfBirth) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.dateOfBirth)) e.dateOfBirth = "Enter a valid date.";
    else if (v.dateOfBirth > today()) e.dateOfBirth = "Date of birth can't be in the future.";
  }
  if (v.linkedinUrl.trim() && !LINKEDIN_RE.test(v.linkedinUrl.trim())) {
    e.linkedinUrl = "Enter your LinkedIn profile address, e.g. https://www.linkedin.com/in/your-name";
  }
  if (v.about.length > 1000) e.about = "Keep this to 1,000 characters or fewer.";
  if (v.designation.length > 100) e.designation = "Keep this to 100 characters or fewer.";
  return e;
}

const pick = (p) => Object.fromEntries(FIELDS.map((k) => [k, p?.[k] || ""]));

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function Field({ id, label, error, help, wide, children }) {
  return (
    <div className={`dh-field${wide ? " wide" : ""}`}>
      <label className="dh-label" htmlFor={id}>{label}</label>
      {children}
      {help}
      {error && (
        <p id={`${id}-err`} className="epp-err" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * My Profile: the signed-in employee's own profile. The server decides whose profile it
 * is from the session; nothing here sends an id or an email. The company email comes from
 * Google and is shown read-only.
 */
export default function EmployeeProfile({ onSessionEnded, onProfileChange, notify }) {
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(pick(null));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  // Pending photo change, applied on Save: { file, preview } | { remove: true } | null
  const [photo, setPhoto] = useState(null);
  const fileInput = useRef(null);
  const firstField = useRef(null);

  const ended = useCallback(
    (err) => {
      if (err.status === 401 || err.status === 403) {
        onSessionEnded(err.data?.code);
        return true;
      }
      return false;
    },
    [onSessionEnded]
  );

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const d = await employeeApi("/profile");
      setProfile(d.profile);
    } catch (err) {
      if (!ended(err)) setLoadError(err);
    }
  }, [ended]);

  useEffect(() => {
    document.title = "My Profile · Dove Health";
    load();
  }, [load]);

  useEffect(() => {
    if (editing) firstField.current?.focus();
  }, [editing]);

  function startEdit() {
    setValues(pick(profile));
    setErrors({});
    setFormError(null);
    setPhoto(null);
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setErrors({});
    setFormError(null);
    setPhoto(null);
  }

  function set(k, v) {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  }

  async function choosePhoto(ev) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    setErrors((e) => ({ ...e, photo: undefined }));
    if (!PHOTO_TYPES.includes(file.type)) return setErrors((e) => ({ ...e, photo: "Choose a JPEG, PNG or WebP image." }));
    if (file.size > PHOTO_MAX_BYTES) return setErrors((e) => ({ ...e, photo: "Photos must be 2 MB or smaller." }));
    try {
      // A data: URL preview (the portal's Content-Security-Policy allows data: images, not blob:).
      setPhoto({ file, preview: await readAsDataUrl(file) });
    } catch {
      setErrors((e) => ({ ...e, photo: "We couldn't read that file." }));
    }
  }

  async function save(ev) {
    ev.preventDefault();
    setFormError(null);
    const e = validate(values);
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`epp-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setSaving(true);
    let next = profile;
    try {
      const body = { ...values, firstName: values.firstName.trim(), lastName: values.lastName.trim(), designation: values.designation.trim(), linkedinUrl: values.linkedinUrl.trim() };
      next = (await employeeApi("/profile", { method: "PUT", body })).profile;
      if (photo?.file) {
        const fd = new FormData();
        fd.append("photo", photo.file);
        next = (await employeeApi("/profile/photo", { method: "POST", body: fd })).profile;
      } else if (photo?.remove && profile.photoUrl) {
        next = (await employeeApi("/profile/photo", { method: "DELETE" })).profile;
      }
      setProfile(next);
      onProfileChange?.({ displayName: next.displayName, photoUrl: next.photoUrl });
      setEditing(false);
      setPhoto(null);
      notify?.({ title: "Profile updated", detail: "Your changes have been saved." });
    } catch (err) {
      if (ended(err)) return;
      // The details may have saved before a photo error: keep what the server now has.
      if (next !== profile) {
        setProfile(next);
        onProfileChange?.({ displayName: next.displayName, photoUrl: next.photoUrl });
      }
      const serverErrors = err.errors || {};
      if (Object.keys(serverErrors).length) {
        setErrors(Object.fromEntries(Object.entries(serverErrors).filter(([k]) => FIELDS.includes(k))));
        if (!FIELDS.some((k) => serverErrors[k])) setFormError(err.message);
      } else if (["PHOTO_TOO_LARGE", "INVALID_IMAGE", "BAD_UPLOAD", "NO_FILE"].includes(err.data?.code) || err.status === 413) {
        setErrors((x) => ({ ...x, photo: err.message }));
        setFormError("Your details were saved, but the photo wasn't uploaded.");
      } else setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <p className="epp-alert" role="alert">
        <AlertCircle size={16} aria-hidden="true" />
        <span>
          {loadError.message}{" "}
          <button type="button" className="epp-btn" style={{ minHeight: 30, marginLeft: 8 }} onClick={load}>Try again</button>
        </span>
      </p>
    );
  }
  if (!profile) {
    return (
      <div className="epp-card">
        <p className="epp-loading" role="status">Loading your profile…</p>
      </div>
    );
  }

  const shownPhoto = photo?.preview || (photo?.remove ? null : profile.photoUrl);
  const name = editing ? `${values.firstName} ${values.lastName}`.trim() || profile.displayName : profile.displayName;
  const err = (k) => errors[k];
  const aria = (k) => ({ "aria-invalid": err(k) ? "true" : undefined, "aria-describedby": err(k) ? `epp-${k}-err` : undefined });

  return (
    <div className="epp">
      <div className="epp-card">
        <div className="epp-head">
          <Avatar name={name} src={shownPhoto} size={88} />
          <div className="epp-head-text">
            <h2>{name}</h2>
            <p>{profile.designation || "Dove Health team member"}</p>
            <span className="epp-verified">
              <BadgeCheck size={14} aria-hidden="true" />
              {profile.email}
            </span>
          </div>
          {!editing && (
            <button type="button" className="epp-btn" onClick={startEdit}>
              <Pencil size={15} aria-hidden="true" />
              Edit Profile
            </button>
          )}
        </div>

        {!editing ? (
          <dl className="epp-details">
            <div>
              <dt>First name</dt>
              <dd>{profile.firstName || <span className="empty">Not added</span>}</dd>
            </div>
            <div>
              <dt>Last name</dt>
              <dd>{profile.lastName || <span className="empty">Not added</span>}</dd>
            </div>
            <div>
              <dt>Company email</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Date of birth</dt>
              <dd className={profile.dateOfBirth ? "" : "empty"}>{profile.dateOfBirth ? formatCalendarDate(profile.dateOfBirth, { weekday: false }) : "Not added"}</dd>
            </div>
            <div>
              <dt>Designation</dt>
              <dd className={profile.designation ? "" : "empty"}>{profile.designation || "Not added"}</dd>
            </div>
            <div>
              <dt>LinkedIn</dt>
              <dd className={profile.linkedinUrl ? "" : "empty"}>
                {profile.linkedinUrl ? (
                  <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer nofollow">
                    View LinkedIn profile <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  "Not added"
                )}
              </dd>
            </div>
            <div className="wide">
              <dt>About me</dt>
              <dd className={profile.about ? "" : "empty"}>{profile.about || "Not added"}</dd>
            </div>
          </dl>
        ) : (
          <form className="epp-form" onSubmit={save} noValidate>
            {formError && (
              <p className="epp-alert" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                {formError}
              </p>
            )}

            <div className="epp-photo">
              <div className="epp-photo-actions">
                <button type="button" className="epp-btn" onClick={() => fileInput.current?.click()}>
                  <Camera size={15} aria-hidden="true" />
                  {shownPhoto ? "Change photo" : "Upload photo"}
                </button>
                {shownPhoto && (
                  <button type="button" className="epp-btn epp-btn--danger" onClick={() => setPhoto(profile.photoUrl ? { remove: true } : null)}>
                    <Trash2 size={15} aria-hidden="true" />
                    Remove
                  </button>
                )}
                <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choosePhoto} aria-label="Profile photo" />
              </div>
              <p className="epp-photo-hint">JPEG, PNG or WebP, up to 2 MB. Photo changes are saved with Save Changes.</p>
              {err("photo") && (
                <p className="epp-err" role="alert">
                  <AlertCircle size={13} aria-hidden="true" />
                  {err("photo")}
                </p>
              )}
            </div>

            <div className="epp-grid">
              <Field id="epp-firstName" label="First name" error={err("firstName")}>
                <input ref={firstField} id="epp-firstName" className="dh-input" autoComplete="given-name" maxLength={60} value={values.firstName} onChange={(e) => set("firstName", e.target.value)} required {...aria("firstName")} />
              </Field>
              <Field id="epp-lastName" label="Last name" error={err("lastName")}>
                <input id="epp-lastName" className="dh-input" autoComplete="family-name" maxLength={60} value={values.lastName} onChange={(e) => set("lastName", e.target.value)} required {...aria("lastName")} />
              </Field>
              <Field
                id="epp-email"
                label="Company email"
                help={
                  <p className="epp-help" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Lock size={12} aria-hidden="true" /> Verified by Google. It can't be changed here.
                  </p>
                }
              >
                <input id="epp-email" className="dh-input" value={profile.email} readOnly aria-readonly="true" />
              </Field>
              <Field id="epp-dateOfBirth" label="Date of birth" error={err("dateOfBirth")}>
                <input id="epp-dateOfBirth" type="date" className="dh-input" max={today()} min="1900-01-01" value={values.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} {...aria("dateOfBirth")} />
              </Field>
              <Field id="epp-designation" label="Designation" error={err("designation")}>
                <input id="epp-designation" className="dh-input" autoComplete="organization-title" maxLength={100} placeholder="e.g. Licensed Clinical Social Worker" value={values.designation} onChange={(e) => set("designation", e.target.value)} {...aria("designation")} />
              </Field>
              <Field id="epp-linkedinUrl" label="LinkedIn URL" error={err("linkedinUrl")}>
                <input id="epp-linkedinUrl" type="url" inputMode="url" className="dh-input" maxLength={300} placeholder="https://www.linkedin.com/in/your-name" value={values.linkedinUrl} onChange={(e) => set("linkedinUrl", e.target.value)} {...aria("linkedinUrl")} />
              </Field>
              <Field
                id="epp-about"
                label="About me"
                wide
                error={err("about")}
                help={
                  <p className="epp-help epp-help--row">
                    <span>A short introduction about yourself.</span>
                    <span>{values.about.length} / 1000</span>
                  </p>
                }
              >
                <textarea id="epp-about" className="dh-input" rows={5} maxLength={1000} value={values.about} onChange={(e) => set("about", e.target.value)} {...aria("about")} />
              </Field>
            </div>

            <div className="epp-actions">
              <button type="button" className="epp-btn" onClick={cancel} disabled={saving}>Cancel</button>
              <button type="submit" className="epp-btn epp-btn--primary" disabled={saving} aria-busy={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
