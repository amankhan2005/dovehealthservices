// The home page "Request an appointment" card (POST /api/enquiry).
// Earlier versions saved these in a separate `enquiries` collection that the dashboard
// never showed. They are now saved with the other appointment requests, so they appear in
// Appointment Enquiries (source "website_enquiry"); older records can be copied over with
// `npm run appointments:import-enquiries` (survey/scripts/import-enquiries.js).

import { handleAppointmentRequest } from "./appointment.controllers.js";

export const createEnquiry = handleAppointmentRequest("enquiry");
