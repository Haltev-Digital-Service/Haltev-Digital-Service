export const ADMIN_SESSION_KEY = "haltev-admin-session";
export const CLIENT_EMAIL_KEY = "haltev-client-email";

export const ADMIN_ACCOUNT = {
  email: "admin@haltev.local",
  password: "admin1234",
  name: "Andrea Suryatanaya",
  role: "Admin Haltev",
} as const;

export const CLIENT_ACCOUNT = {
  email: "client@bestkids.local",
  password: "client1234",
  name: "Nadia Putri",
  role: "Client · Bestkids",
  clientId: "bestkids",
} as const;
