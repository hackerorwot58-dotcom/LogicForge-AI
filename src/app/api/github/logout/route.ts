import {
  githubSessionCookie,
  serializeGitHubCookie,
} from "@/lib/github";

export async function POST() {
  return Response.json(
    { disconnected: true },
    {
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": serializeGitHubCookie(githubSessionCookie, "", 0),
      },
    },
  );
}
