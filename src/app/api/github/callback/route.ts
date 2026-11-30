import {
  encryptGitHubSession,
  getGitHubOAuthConfig,
  githubSessionCookie,
  githubSessionMaxAge,
  githubStateCookie,
  matchesGitHubState,
  readCookie,
  serializeGitHubCookie,
  type GitHubProfile,
} from "@/lib/github";

function redirectHome(status: string, cookies: string[] = []) {
  const response = new Response(null, {
    status: 303,
    headers: {
      Location: `/?github=${encodeURIComponent(status)}`,
      "Cache-Control": "no-store",
    },
  });
  for (const cookie of cookies) response.headers.append("Set-Cookie", cookie);
  return response;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const config = getGitHubOAuthConfig();
  const clearStateCookie = serializeGitHubCookie(githubStateCookie, "", 0, "/api/github/callback");
  if (!config) return redirectHome("not_configured", [clearStateCookie]);

  const requestUrl = new URL(request.url);
  const providerError = requestUrl.searchParams.get("error");
  if (providerError) {
    return redirectHome(
      providerError === "access_denied" ? "cancelled" : "oauth_failed",
      [clearStateCookie],
    );
  }

  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  const savedState = readCookie(request, githubStateCookie);
  if (!code || !matchesGitHubState(savedState, state)) {
    return redirectHome("oauth_failed", [clearStateCookie]);
  }

  try {
    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "User-Agent": "LogicForge-AI",
        },
        body: JSON.stringify({
          client_id: config.clientId,
          client_secret: config.clientSecret,
          code,
          redirect_uri: config.redirectUri,
        }),
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      },
    );
    const tokenPayload = asRecord(await readJson(tokenResponse));
    const token =
      tokenResponse.ok && typeof tokenPayload?.access_token === "string"
        ? tokenPayload.access_token
        : null;
    if (!token) return redirectHome("oauth_failed", [clearStateCookie]);

    const profileResponse = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "LogicForge-AI",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    const profilePayload = asRecord(await readJson(profileResponse));
    if (
      !profileResponse.ok ||
      typeof profilePayload?.id !== "number" ||
      typeof profilePayload.login !== "string" ||
      typeof profilePayload.avatar_url !== "string" ||
      typeof profilePayload.html_url !== "string"
    ) {
      return redirectHome("oauth_failed", [clearStateCookie]);
    }

    const profile: GitHubProfile = {
      id: profilePayload.id,
      login: profilePayload.login,
      name: typeof profilePayload.name === "string" ? profilePayload.name : null,
      avatarUrl: profilePayload.avatar_url,
      htmlUrl: profilePayload.html_url,
    };
    const sessionCookieValue = encryptGitHubSession(
      {
        token,
        profile,
        expiresAt: Date.now() + githubSessionMaxAge * 1000,
      },
      config.sessionSecret,
    );
    const sessionCookie = serializeGitHubCookie(
      githubSessionCookie,
      sessionCookieValue,
      githubSessionMaxAge,
    );
    return redirectHome("connected", [clearStateCookie, sessionCookie]);
  } catch {
    return redirectHome("oauth_failed", [clearStateCookie]);
  }
}
