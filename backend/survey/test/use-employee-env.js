// Imported first by employee portal tests (before helpers.js loads the app), so the
// portal is configured. Test values only: a reserved ".test" company domain and a
// fictional OAuth client — never real accounts, addresses or credentials.
process.env.EMPLOYEE_PORTAL_URL = "https://employee.site.test";
process.env.GOOGLE_OAUTH_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
process.env.GOOGLE_OAUTH_CLIENT_SECRET = "test-client-secret-not-real";
process.env.EMPLOYEE_ALLOWED_EMAIL_DOMAINS = "dove-staff.test";
process.env.EMPLOYEE_REQUIRE_GOOGLE_WORKSPACE = "true";
process.env.EMPLOYEE_TIME_ZONE = "America/New_York";

export const COMPANY_DOMAIN = "dove-staff.test";
export const CLIENT_ID = process.env.GOOGLE_OAUTH_CLIENT_ID;
