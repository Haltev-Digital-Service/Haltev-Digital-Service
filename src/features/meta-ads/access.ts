// Siapa boleh melihat ad account mana. Fungsi murni supaya bisa diuji.

const withPrefix = (id: string) => (id.startsWith("act_") ? id : `act_${id}`);
const split = (value: string | undefined) => (value ?? "").split(",").map((part) => part.trim()).filter(Boolean);

export type ClientAccount = { clientId: string; accountId: string };

/** Format env: "bestkids:act_123,kopi-senja:act_456". Satu client boleh muncul lebih dari sekali. */
export function parseClientAccounts(value: string | undefined): ClientAccount[] {
  return split(value).flatMap((part) => {
    const [clientId, accountId] = part.split(":").map((piece) => piece.trim());
    return clientId && accountId ? [{ clientId, accountId: withPrefix(accountId) }] : [];
  });
}

export const parseAccountIds = (value: string | undefined) => split(value).map(withPrefix);

/**
 * Akun Haltev dibaca dengan token System User. Akun client yang belum dibagikan ke portfolio Haltev
 * dibaca dengan token akun pribadi admin, bila diisi.
 */
export function tokenFor(config: { token: string; userToken: string; accountIds: string[] }, accountId: string) {
  return config.accountIds.includes(accountId) ? config.token : config.userToken || config.token;
}

/** Tanpa clientId berarti admin: semua akun. Dengan clientId: hanya akun milik client itu. */
export function allowedAccounts(
  config: { accountIds: string[]; clientAccounts: ClientAccount[] },
  clientId?: string,
): string[] {
  const owned = config.clientAccounts.filter((link) => clientId === undefined || link.clientId === clientId);
  const ids = owned.map((link) => link.accountId);
  return [...new Set(clientId === undefined ? [...config.accountIds, ...ids] : ids)];
}
