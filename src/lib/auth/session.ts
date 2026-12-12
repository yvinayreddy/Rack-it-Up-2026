/**
 * Session lookup.
 *
 * Authentication is the next milestone (see README roadmap). Until it exists
 * every protected route returns 401 through `requireUser`, which keeps the
 * security boundary explicit instead of inventing a fake user.
 */
export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  // TODO(auth): read the session cookie / OAuth token and load the user.
  return null;
}

export class UnauthenticatedError extends Error {
  constructor() {
    super("Not authenticated. Sign-in is not implemented yet.");
    this.name = "UnauthenticatedError";
  }
}

/** Throwing variant for route handlers that need a user to continue. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}
