import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const githubSessionCookie = "logicforge_github_session";
export const githubStateCookie = "logicforge_github_state";
export const githubSessionMaxAge = 60 * 60 * 24 * 7;

export type GitHubProfile = {
  id: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
};

export type GitHubSession = {
  token: string;
  profile: GitHubProfile;
  expiresAt: number;
};

export type GitHubOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  sessionSecret: string;
};

export function getGitHubOAuthConfig(): GitHubOAuthConfig | null {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  const redirectUri = process.env.GITHUB_REDIRECT_URI?.trim();
  const sessionSecret = process.env.GITHUB_SESSION_SECRET ?? "";

  if (
    !clientId ||
    !clientSecret ||
    sessionSecret.length < 32 ||
    !redirectUri
  ) {
    return null;
  }

  let redirect: URL;
  try {
    redirect = new URL(redirectUri);
  } catch {
    return null;
  }

  const isLocalHttp =
    redirect.protocol === "http:" &&
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(redirect.hostname);

  if (
    (redirect.protocol !== "https:" && !isLocalHttp) ||
    redirect.username ||
    redirect.password ||
    redirect.hash
  ) {
    return null;
  }

  return { clientId, clientSecret, redirectUri, sessionSecret };
}

export function createGitHubState() {
  return randomBytes(32).toString("hex");
}

export function matchesGitHubState(expected: string | null, actual: string | null) {
  if (!expected || !actual) return false;
  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(actual);
  return (
    expectedBytes.length === actualBytes.length &&
    timingSafeEqual(expectedBytes, actualBytes)
  );
}

export function serializeGitHubCookie(
  name: string,
  value: string,
  maxAge: number,
  path = "/",
) {
  const attributes = [
    `${name}=${value}`,
    `Path=${path}`,
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  return attributes.join("; ");
}

export function readCookie(request: Request, name: string): string | null {
  const cookies = request.headers.get("cookie");
  if (!cookies) return null;

  for (const cookie of cookies.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    return cookie.slice(separator + 1).trim();
  }
  return null;
}

function getEncryptionKey(secret: string) {
  if (secret.length < 32) {
    throw new Error("GITHUB_SESSION_SECRET must contain at least 32 characters.");
  }
  return createHash("sha256").update(secret, "utf8").digest();
}

export function encryptGitHubSession(session: GitHubSession, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(secret), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

function isGitHubSession(value: unknown): value is GitHubSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<GitHubSession>;
  const profile = session.profile;
  return (
    typeof session.token === "string" &&
    session.token.length > 0 &&
    typeof session.expiresAt === "number" &&
    session.expiresAt > Date.now() &&
    !!profile &&
    typeof profile === "object" &&
    typeof profile.id === "number" &&
    typeof profile.login === "string" &&
    (typeof profile.name === "string" || profile.name === null) &&
    typeof profile.avatarUrl === "string" &&
    typeof profile.htmlUrl === "string"
  );
}

export function decryptGitHubSession(
  encryptedSession: string,
  secret: string,
): GitHubSession | null {
  try {
    const payload = Buffer.from(encryptedSession, "base64url");
    if (payload.length <= 28) return null;

    const iv = payload.subarray(0, 12);
    const authTag = payload.subarray(12, 28);
    const encrypted = payload.subarray(28);
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(secret),
      iv,
    );
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");
    const session: unknown = JSON.parse(plaintext);
    return isGitHubSession(session) ? session : null;
  } catch {
    return null;
  }
}

export function readGitHubSession(request: Request): GitHubSession | null {
  const config = getGitHubOAuthConfig();
  const encryptedSession = readCookie(request, githubSessionCookie);
  if (!config || !encryptedSession) return null;
  return decryptGitHubSession(encryptedSession, config.sessionSecret);
}

export function parseGitHubRepositoryInput(
  input: string,
): { owner: string; repository: string } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let pathname: string;
  if (/^https?:\/\//i.test(trimmed)) {
    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      return null;
    }
    if (
      url.protocol !== "https:" ||
      url.hostname !== "github.com" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      return null;
    }
    pathname = url.pathname;
  } else {
    if (trimmed.includes("://") || trimmed.includes("?") || trimmed.includes("#")) {
      return null;
    }
    pathname = trimmed;
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length !== 2) return null;

  const [owner, rawRepository] = segments;
  const repository = rawRepository.replace(/\.git$/i, "");
  if (
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner) ||
    !/^[A-Za-z0-9._-]{1,100}$/.test(repository) ||
    repository === "." ||
    repository === ".."
  ) {
    return null;
  }

  return { owner, repository };
}
