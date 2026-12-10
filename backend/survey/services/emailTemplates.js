import { escapeHtml } from "../lib/http.js";

const BRAND = "#0b4077";
const INK = "#0f2540";
const MUTED = "#5b6878";
const PAPER = "#f6f4ef";
const LINE = "#e3e0d9";

const COPY = {
  employee: {
    subject: "Share your feedback: Dove Health Employee Survey",
    heading: "How is work going?",
    body: "We'd like to hear about your experience working at Dove Health — the work environment, support from your team, workload and communication. The survey takes about three minutes.",
  },
  client: {
    subject: "How was your experience with Dove Health?",
    heading: "Tell us about your experience",
    body: "Your feedback about our services, staff and support helps us improve. The survey takes about two minutes. Please do not include medical details in your answers.",
  },
};

export function defaultSubject(surveyType) {
  return COPY[surveyType].subject;
}

// personal: an invitation link (pre-filled, single use); otherwise the public survey link.
// unsubscribeUrl: shown in the footer of every survey email.
export function invitationEmail({ surveyType, name, link, subject, message, expiresAt, personal = true, unsubscribeUrl = "" }) {
  const copy = COPY[surveyType];
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const intro = message?.trim() || copy.body;
  const expires = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : null;
  const finalSubject = subject?.trim() || copy.subject;

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(finalSubject)}</title></head>
<body style="margin:0;padding:0;background:${PAPER};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${LINE};border-radius:8px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;">
    <tr><td style="padding:22px 32px;border-bottom:1px solid ${LINE};">
      <span style="font-size:18px;font-weight:700;letter-spacing:-0.01em;color:${BRAND};">Dove Health</span>
    </td></tr>
    <tr><td style="padding:32px 32px 8px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#436585;">${surveyType === "employee" ? "Employee survey" : "Share your feedback"}</p>
      <h1 style="margin:0 0 18px;font-size:24px;line-height:1.25;font-weight:600;color:${INK};">${escapeHtml(copy.heading)}</h1>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:${INK};">Hi ${escapeHtml(first)},</p>
      <p style="margin:0 0 26px;font-size:15px;line-height:1.65;color:${INK};white-space:pre-line;">${escapeHtml(intro)}</p>
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:6px;background:${BRAND};">
        <a href="${escapeHtml(link)}" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">Start the survey</a>
      </td></tr></table>
      <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:${MUTED};">${personal ? `This link is personal to you${expires ? ` and works until ${escapeHtml(expires)}` : ""}. ` : ""}If the button doesn't work, copy this address into your browser:<br><a href="${escapeHtml(link)}" style="color:${BRAND};word-break:break-all;">${escapeHtml(link)}</a></p>
    </td></tr>
    <tr><td style="padding:24px 32px 28px;">
      <p style="margin:0;padding-top:18px;border-top:1px solid ${LINE};font-size:12px;line-height:1.6;color:${MUTED};">Please don't reply with personal health information. If you are in crisis, call or text 988, or call 911 in an emergency.<br>Dove Health · 2101 St Paul St, 1st FL, Baltimore, MD 21218${unsubscribeUrl ? `<br><a href="${escapeHtml(unsubscribeUrl)}" style="color:${MUTED};">Unsubscribe from survey emails</a>` : ""}</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Hi ${first},`,
    "",
    intro,
    "",
    `Start the survey: ${link}`,
    personal ? (expires ? `This link is personal to you and works until ${expires}.` : "This link is personal to you.") : "",
    "",
    "Please don't reply with personal health information. If you are in crisis, call or text 988, or call 911 in an emergency.",
    "Dove Health · 2101 St Paul St, 1st FL, Baltimore, MD 21218",
    ...(unsubscribeUrl ? ["", `Unsubscribe from survey emails: ${unsubscribeUrl}`] : []),
  ].join("\n");

  return { subject: finalSubject, html, text };
}
