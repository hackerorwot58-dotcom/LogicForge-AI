import {
  createGitHubState,
  getGitHubOAuthConfig,
  githubStateCookie,
  serializeGitHubCookie,
} from "@/lib/github";

function redirectHome(status: string) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/?github=${encodeURIComponent(status)}`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET() {
  const config = getGitHubOAuthConfig();
  if (!config) return redirectHome("not_configured");

  const state = createGitHubState();
  const authorizationUrl = new URL("https://github.com/login/oauth/authorize");
  authorizationUrl.searchParams.set("client_id", config.clientId);
  authorizationUrl.searchParams.set("redirect_uri", config.redirectUri);
  authorizationUrl.searchParams.set("state", state);
  authorizationUrl.searchParams.set("allow_signup", "true");

  const response = new Response(null, {
    status: 303,
    headers: {
      Location: authorizationUrl.toString(),
      "Cache-Control": "no-store",
    },
  });
  response.headers.append(
    "Set-Cookie",
    serializeGitHubCookie(githubStateCookie, state, 600, "/api/github/callback"),
  );
  return response;
}
