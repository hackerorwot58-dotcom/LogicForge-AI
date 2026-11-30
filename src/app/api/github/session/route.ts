import {
  getGitHubOAuthConfig,
  readGitHubSession,
} from "@/lib/github";

export async function GET(request: Request) {
  const session = readGitHubSession(request);
  return Response.json(
    {
      configured: getGitHubOAuthConfig() !== null,
      user: session?.profile ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
