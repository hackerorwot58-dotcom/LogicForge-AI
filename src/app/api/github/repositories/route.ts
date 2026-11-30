import {
  parseGitHubRepositoryInput,
  readGitHubSession,
} from "@/lib/github";

type GitHubRepository = {
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  defaultBranch: string;
  stars: number;
  language: string | null;
};

type GitHubFile = {
  name: string;
  path: string;
  type: "file" | "directory";
  htmlUrl: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function fetchGitHubJson(url: string, token: string | null) {
  const headers = new Headers({
    Accept: "application/vnd.github+json",
    "User-Agent": "LogicForge-AI",
    "X-GitHub-Api-Version": "2022-11-28",
  });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (response.status === 401 && token) {
    return fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "LogicForge-AI",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  }
  return response;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function repositoryPath(owner: string, repository: string) {
  return `${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`;
}

function getPublicApiError(response: Response) {
  if (response.status === 404) {
    return errorResponse("Repository not found or it is not public.", 404);
  }
  if (
    response.status === 403 &&
    response.headers.get("x-ratelimit-remaining") === "0"
  ) {
    return errorResponse("GitHub's public API rate limit was reached. Try again later.", 429);
  }
  return errorResponse("GitHub could not load that repository. Try again later.", 502);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Send a valid JSON request.", 400);
  }

  const record = asRecord(body);
  const input =
    typeof record?.repository === "string" ? record.repository : null;
  const repositoryInput = input ? parseGitHubRepositoryInput(input) : null;
  if (!repositoryInput) {
    return errorResponse(
      "Enter a public GitHub repository URL or owner/repository.",
      400,
    );
  }

  const token = readGitHubSession(request)?.token ?? null;
  const apiPath = repositoryPath(
    repositoryInput.owner,
    repositoryInput.repository,
  );

  try {
    const repositoryResponse = await fetchGitHubJson(
      `https://api.github.com/repos/${apiPath}`,
      token,
    );
    if (!repositoryResponse.ok) return getPublicApiError(repositoryResponse);

    const repositoryPayload = asRecord(await readJson(repositoryResponse));
    const owner = asRecord(repositoryPayload?.owner);
    if (repositoryPayload?.private === true) {
      return errorResponse("Repository not found or it is not public.", 404);
    }
    if (
      !repositoryPayload ||
      repositoryPayload.private !== false ||
      typeof repositoryPayload.name !== "string" ||
      typeof repositoryPayload.default_branch !== "string" ||
      typeof repositoryPayload.stargazers_count !== "number"
    ) {
      return errorResponse("GitHub returned an invalid repository response.", 502);
    }

    const repoOwner =
      typeof owner?.login === "string" ? owner.login : repositoryInput.owner;
    const repoName = repositoryPayload.name;
    const defaultBranch = repositoryPayload.default_branch;
    const repository: GitHubRepository = {
      name: repoName,
      fullName: `${repoOwner}/${repoName}`,
      description:
        typeof repositoryPayload.description === "string"
          ? repositoryPayload.description
          : null,
      htmlUrl: `https://github.com/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}`,
      defaultBranch,
      stars: repositoryPayload.stargazers_count,
      language:
        typeof repositoryPayload.language === "string"
          ? repositoryPayload.language
          : null,
    };

    const [contentsResponse, readmeResponse] = await Promise.all([
      fetchGitHubJson(
        `https://api.github.com/repos/${apiPath}/contents`,
        token,
      ),
      fetchGitHubJson(
        `https://api.github.com/repos/${apiPath}/readme`,
        token,
      ),
    ]);

    if (!contentsResponse.ok && contentsResponse.status !== 404) {
      return getPublicApiError(contentsResponse);
    }
    if (!readmeResponse.ok && readmeResponse.status !== 404) {
      return getPublicApiError(readmeResponse);
    }

    const contentsPayload = contentsResponse.ok
      ? await readJson(contentsResponse)
      : null;
    const files: GitHubFile[] = Array.isArray(contentsPayload)
      ? contentsPayload
          .slice(0, 50)
          .flatMap((item): GitHubFile[] => {
            const file = asRecord(item);
            if (
              !file ||
              typeof file.name !== "string" ||
              typeof file.path !== "string" ||
              (file.type !== "file" && file.type !== "dir")
            ) {
              return [];
            }
            const encodedPath = file.path
              .split("/")
              .map(encodeURIComponent)
              .join("/");
            return [
              {
                name: file.name,
                path: file.path,
                type: file.type === "dir" ? "directory" : "file",
                htmlUrl: `https://github.com/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/${file.type === "dir" ? "tree" : "blob"}/${encodeURIComponent(defaultBranch)}/${encodedPath}`,
              },
            ];
          })
      : [];

    let readme: string | null = null;
    if (readmeResponse.ok) {
      const readmePayload = asRecord(await readJson(readmeResponse));
      if (
        typeof readmePayload?.content === "string" &&
        readmePayload.encoding === "base64"
      ) {
        readme = Buffer.from(readmePayload.content, "base64")
          .toString("utf8")
          .slice(0, 50000);
      }
    }

    return Response.json(
      { repository, files, readme },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return errorResponse("GitHub is temporarily unavailable. Try again later.", 502);
  }
}
