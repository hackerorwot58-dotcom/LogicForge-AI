"use client";

import { useEffect, useState } from "react";
import type { GitHubProfile } from "@/lib/github";

type ConnectionState = {
  configured: boolean;
  user: GitHubProfile | null;
};

type RepositoryResult = {
  repository: {
    name: string;
    fullName: string;
    description: string | null;
    htmlUrl: string;
    defaultBranch: string;
    stars: number;
    language: string | null;
  };
  files: {
    name: string;
    path: string;
    type: "file" | "directory";
    htmlUrl: string;
  }[];
  readme: string | null;
};

function isProfile(value: unknown): value is GitHubProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<GitHubProfile>;
  return (
    typeof profile.id === "number" &&
    typeof profile.login === "string" &&
    (typeof profile.name === "string" || profile.name === null) &&
    typeof profile.avatarUrl === "string" &&
    typeof profile.htmlUrl === "string"
  );
}

function isRepositoryResult(value: unknown): value is RepositoryResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<RepositoryResult>;
  const repository = result.repository;
  return (
    !!repository &&
    typeof repository.name === "string" &&
    typeof repository.fullName === "string" &&
    (typeof repository.description === "string" ||
      repository.description === null) &&
    typeof repository.htmlUrl === "string" &&
    typeof repository.defaultBranch === "string" &&
    typeof repository.stars === "number" &&
    (typeof repository.language === "string" || repository.language === null) &&
    Array.isArray(result.files) &&
    result.files.every(
      (file) =>
        !!file &&
        typeof file.name === "string" &&
        typeof file.path === "string" &&
        (file.type === "file" || file.type === "directory") &&
        typeof file.htmlUrl === "string",
    ) &&
    (typeof result.readme === "string" || result.readme === null)
  );
}

async function getResponseError(response: Response) {
  try {
    const payload: unknown = await response.json();
    if (
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
    ) {
      return payload.error;
    }
  } catch {
    return "The request returned an invalid response.";
  }
  return `The request failed (${response.status}).`;
}

export default function GitHubWorkspace() {
  const [connection, setConnection] = useState<ConnectionState | null>(null);
  const [connectionLoading, setConnectionLoading] = useState(true);
  const [connectionError, setConnectionError] = useState("");
  const [repositoryInput, setRepositoryInput] = useState("");
  const [repositoryResult, setRepositoryResult] =
    useState<RepositoryResult | null>(null);
  const [repositoryError, setRepositoryError] = useState("");
  const [repositoryLoading, setRepositoryLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadConnection() {
      try {
        const response = await fetch("/api/github/session", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`GitHub session check failed (${response.status}).`);
        }
        const payload: unknown = await response.json();
        if (
          !payload ||
          typeof payload !== "object" ||
          !("configured" in payload) ||
          typeof payload.configured !== "boolean" ||
          !("user" in payload) ||
          (payload.user !== null && !isProfile(payload.user))
        ) {
          throw new Error("GitHub returned an invalid session response.");
        }
        if (active) {
          setConnection({
            configured: payload.configured,
            user: payload.user,
          });
          setConnectionError("");
        }
      } catch (error) {
        if (active) {
          setConnectionError(
            error instanceof Error
              ? error.message
              : "Could not check the GitHub connection.",
          );
        }
      } finally {
        if (active) setConnectionLoading(false);
      }
    }

    void loadConnection();
    return () => {
      active = false;
    };
  }, []);

  async function loadRepository(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRepositoryError("");
    setRepositoryResult(null);
    setRepositoryLoading(true);

    try {
      const response = await fetch("/api/github/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repository: repositoryInput }),
      });
      if (!response.ok) throw new Error(await getResponseError(response));

      const payload: unknown = await response.json();
      if (!isRepositoryResult(payload)) {
        throw new Error("GitHub returned an invalid repository response.");
      }
      setRepositoryResult(payload);
    } catch (error) {
      setRepositoryError(
        error instanceof Error
          ? error.message
          : "Could not load this public repository.",
      );
    } finally {
      setRepositoryLoading(false);
    }
  }

  async function disconnectGitHub() {
    setConnectionError("");
    try {
      const response = await fetch("/api/github/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error(`GitHub disconnect failed (${response.status}).`);
      }
      setConnection((current) =>
        current ? { ...current, user: null } : current,
      );
    } catch (error) {
      setConnectionError(
        error instanceof Error ? error.message : "Could not disconnect GitHub.",
      );
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">OPEN SOURCE WORKSPACE</div>
          <h1>Connect with GitHub.</h1>
          <p>Explore public projects or link your GitHub account.</p>
        </div>
      </div>

      <div className="github-layout">
        <section className="panel github-connection-panel">
          <div className="github-panel-heading">
            <span className="github-mark" aria-hidden="true">
              GH
            </span>
            <div>
              <span className="eyebrow">ACCOUNT CONNECTION</span>
              <h2>Sign in with GitHub</h2>
            </div>
          </div>

          {connectionLoading ? (
            <p className="github-muted" role="status">
              Checking your GitHub connection…
            </p>
          ) : connectionError ? (
            <p className="github-error" role="alert">
              {connectionError}
            </p>
          ) : connection?.user ? (
            <div className="github-profile">
              <div>
                <b>{connection.user.name || connection.user.login}</b>
                <a
                  href={`https://github.com/${encodeURIComponent(connection.user.login)}`}
                  rel="noreferrer"
                  target="_blank"
                >
                  @{connection.user.login}
                </a>
              </div>
              <button
                className="button button-soft"
                onClick={disconnectGitHub}
                type="button"
              >
                Disconnect
              </button>
            </div>
          ) : connection?.configured ? (
            <a className="button button-dark github-connect-button" href="/api/github/auth/start">
              <span>Connect GitHub account</span>
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <div className="github-setup-note" role="status">
              <b>Account sign-in needs GitHub OAuth setup.</b>
              <p>
                Add the server-side GitHub OAuth settings from the README to
                enable this for your deployment. Public repository browsing is
                available without signing in.
              </p>
            </div>
          )}

          <p className="github-privacy-note">
            Sign-in verifies your account only. This app requests no repository
            write access and never pushes changes.
          </p>
        </section>

        <section className="panel github-repository-panel">
          <div className="eyebrow">PUBLIC REPOSITORY EXPLORER</div>
          <h2>Explore a public project</h2>
          <p>
            Paste a GitHub repository URL or enter an owner and repository name.
          </p>
          <form className="github-repository-form" onSubmit={loadRepository}>
            <label htmlFor="github-repository">Repository</label>
            <div>
              <input
                autoComplete="url"
                id="github-repository"
                onChange={(event) => setRepositoryInput(event.target.value)}
                placeholder="https://github.com/owner/repository"
                required
                value={repositoryInput}
              />
              <button
                className="button button-primary"
                disabled={repositoryLoading}
                type="submit"
              >
                {repositoryLoading ? "Loading…" : "Explore"}
              </button>
            </div>
          </form>
          <p className="github-privacy-note">
            Read-only: shows repository details, top-level files, and README.
            Private repositories and code execution are not supported.
          </p>
          {repositoryError && (
            <p className="github-error" role="alert">
              {repositoryError}
            </p>
          )}
        </section>

        {repositoryResult && (
          <section className="panel github-repository-result">
            <div className="github-result-header">
              <div>
                <span className="eyebrow">PUBLIC REPOSITORY</span>
                <h2>{repositoryResult.repository.fullName}</h2>
                <p>
                  {repositoryResult.repository.description ||
                    "No description provided."}
                </p>
              </div>
              <a
                className="button button-soft"
                href={repositoryResult.repository.htmlUrl}
                rel="noreferrer"
                target="_blank"
              >
                Open on GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="github-repository-meta">
              <span>Branch: {repositoryResult.repository.defaultBranch}</span>
              <span>{repositoryResult.repository.stars.toLocaleString()} stars</span>
              {repositoryResult.repository.language && (
                <span>{repositoryResult.repository.language}</span>
              )}
            </div>
            <div className="github-project-content">
              <div>
                <h3>Top-level files</h3>
                {repositoryResult.files.length ? (
                  <ul className="github-file-list">
                    {repositoryResult.files.map((file) => (
                      <li key={file.path}>
                        <a
                          href={file.htmlUrl}
                          rel="noreferrer"
                          target="_blank"
                        >
                          <span aria-hidden="true">
                            {file.type === "directory" ? "▰" : "▤"}
                          </span>
                          {file.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="github-muted">No top-level files found.</p>
                )}
              </div>
              <div>
                <h3>README preview</h3>
                {repositoryResult.readme ? (
                  <pre className="github-readme">{repositoryResult.readme}</pre>
                ) : (
                  <p className="github-muted">This repository has no README.</p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
