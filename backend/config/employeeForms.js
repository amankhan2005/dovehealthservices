// Employee-area forms (with QR codes on the website's /employee page). Served only
// to a signed-in employee — Google sign-in, company accounts only — by
// GET /api/survey/employee/resources. Never shipped in the public JavaScript.
// Add or reorder entries here; the Employee page renders whatever is listed.
export const EMPLOYEE_FORMS = [
  {
    id: "sep",
    title: "SEP Form",
    description: "Supported Employment Program referral form.",
    url: "https://pdf.ac/X95pgLaU",
  },
  {
    id: "dla-20",
    title: "DLA-20 Form",
    description: "Daily Living Activities functional assessment.",
    url: "https://pdf.ac/g_U1axCZ",
  },
  {
    id: "consent",
    title: "Consent Form",
    description: "General authorization and consent to treatment.",
    url: "https://pdf.ac/Uziw3Oltxq",
  },
  {
    id: "prp-consent",
    title: "PRP Consent Form",
    description: "Psychiatric Rehabilitation Program consent.",
    url: "https://pdf.ac/MhJMWzQID",
  },
  {
    id: "carelon-discharge",
    title: "Carelon Discharge Form",
    description: "Carelon discharge summary and closure documentation.",
    url: "https://pdf.ac/SxxbNrskle",
  },
  {
    id: "supervision-contract-prp",
    title: "Supervision Contract PRP",
    description: "Supervision agreement for Psychiatric Rehabilitation Program staff.",
    url: "https://pdf.ac/bn9FqjbbV",
  },
  {
    id: "PRP Referral Form",
    title: "PRP Referral Form",
    description: "Referral form for the Psychiatric Rehabilitation Program.",
    url: "https://pdf.ac/qn5k5kcr",
  }
];
