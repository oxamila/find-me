// Values shared by the item form (client component) and the item actions
// (server). Kept out of lib/schemas.ts so importing it never pulls zod into
// the client bundle.

// The location dropdown's "Other" choice. The action turns the typed place
// into a real location row (reused by name), so only the form itself ever
// sees this value.
export const OTHER_LOCATION = "__other__";
