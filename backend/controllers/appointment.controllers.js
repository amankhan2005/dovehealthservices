// Public appointment requests.
//   POST /api/appointment  the Book an Appointment page (/book-appointment)
//   POST /api/enquiry      the home page "Request an appointment" card (enquiry.Controllers.js)
// Both are validated on the server and saved in the `appointments` collection, which the
// Super Admin dashboard lists (Appointment Enquiries). Success is reported only after the
// enquiry is saved; the confirmation email is attempted afterwards and its outcome is
// recorded on the enquiry (a failed email never undoes the save). Spam checks never reject a
// valid request: they decide whether it is listed under Spam and whether emails are sent.
//   GET /api/appointment/form-token?form=book|enquiry  security question + signed form token

import { deliverConfirmation, notifyTeam, referenceOf, submitAppointment } from "../survey/services/appointments.js";
import { issueFormToken } from "../survey/services/spamGuard.js";

const EMAIL_WAIT_MS = 8_000;

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([promise, new Promise((resolve) => (timer = setTimeout(() => resolve(null), ms)))]).finally(() => clearTimeout(timer));
}

export function handleAppointmentRequest(kind) {
  return async function (req, res) {
    try {
      const result = await submitAppointment(req.body, { kind, ip: req.ip });
      if (result.errors) {
        return res.status(400).json({ ok: false, code: "VALIDATION_FAILED", message: "Please check the highlighted fields.", errors: result.errors });
      }
      const { appointment, duplicate } = result;
      let emailStatus = appointment.confirmationEmail?.status || null;
      // Spam / needs review: saved like any other request (and answered the same way, so the
      // checks aren't revealed to bots), but no emails go out until an admin has looked at it.
      const held = appointment.spam && appointment.spam.status !== "ok";
      if (!duplicate && held) {
        emailStatus = null;
        if (appointment.spam.status === "review") await notifyTeam(appointment);
      } else if (!duplicate) {
        // Saved. Now the emails; neither can fail the request. The confirmation's state is
        // stored, and anything left pending is retried by the hourly maintenance.
        const [confirmed] = await Promise.allSettled([withTimeout(deliverConfirmation(appointment._id), EMAIL_WAIT_MS), notifyTeam(appointment)]);
        emailStatus = confirmed.status === "fulfilled" && confirmed.value ? confirmed.value.confirmationEmail.status : "pending";
      }
      return res.status(duplicate ? 200 : 201).json({
        ok: true,
        duplicate,
        reference: referenceOf(appointment),
        confirmationEmail: emailStatus === "held" ? null : emailStatus,
        message: "Thank you. Your appointment request has been received. Our team will review it and contact you about the next steps.",
      });
    } catch (err) {
      console.error("[appointments] could not save a request:", err.message);
      return res.status(500).json({ ok: false, message: "We couldn't save your request. Please try again, or call us at +1 (410) 988-2335." });
    }
  };
}

export const createAppointment = handleAppointmentRequest("book");

// Security question + signed token for the two forms (see survey/services/spamGuard.js).
export function getFormToken(req, res) {
  const form = req.query.form === "enquiry" ? "enquiry" : "book";
  const { token, challenge, expiresAt } = issueFormToken({ form });
  res.set("Cache-Control", "no-store");
  res.json({ ok: true, token, challenge, expiresAt });
}
