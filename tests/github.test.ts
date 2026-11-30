import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptGitHubSession,
  encryptGitHubSession,
  matchesGitHubState,
  parseGitHubRepositoryInput,
  type GitHubSession,
} from "../src/lib/github";

const sessionSecret = "test-session-secret-with-more-than-32-characters";
const session: GitHubSession = {
  token: "test-access-token",
  profile: {
    id: 123,
    login: "logic-learner",
    name: "Logic Learner",
    avatarUrl: "https://avatars.githubusercontent.com/u/123",
    htmlUrl: "https://github.com/logic-learner",
  },
  expiresAt: Date.now() + 60_000,
};

test("GitHub repository input accepts public URLs and owner/repository names", () => {
  assert.deepEqual(
    parseGitHubRepositoryInput("https://github.com/octo-org/logic-forge.git"),
    { owner: "octo-org", repository: "logic-forge" },
  );
  assert.deepEqual(parseGitHubRepositoryInput("octo-org/logic-forge"), {
    owner: "octo-org",
    repository: "logic-forge",
  });
  assert.equal(parseGitHubRepositoryInput("https://github.com.evil.test/a/b"), null);
  assert.equal(parseGitHubRepositoryInput("https://github.com/a/b/issues"), null);
  assert.equal(parseGitHubRepositoryInput("owner/../private"), null);
  assert.equal(parseGitHubRepositoryInput("http://github.com/owner/repo"), null);
});

test("GitHub OAuth states require exact matches", () => {
  assert.equal(matchesGitHubState("same-state", "same-state"), true);
  assert.equal(matchesGitHubState("state-one", "state-two"), false);
  assert.equal(matchesGitHubState(null, "state"), false);
});

test("GitHub sessions are encrypted, expire, and reject tampering", () => {
  const encrypted = encryptGitHubSession(session, sessionSecret);

  assert.deepEqual(decryptGitHubSession(encrypted, sessionSecret), session);
  assert.equal(decryptGitHubSession(encrypted, "a different long session secret"), null);

  const tampered = Buffer.from(encrypted, "base64url");
  tampered[tampered.length - 1] ^= 1;
  assert.equal(
    decryptGitHubSession(tampered.toString("base64url"), sessionSecret),
    null,
  );

  const expired = encryptGitHubSession(
    { ...session, expiresAt: Date.now() - 1 },
    sessionSecret,
  );
  assert.equal(decryptGitHubSession(expired, sessionSecret), null);
});
