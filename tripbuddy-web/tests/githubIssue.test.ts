import test from "node:test";
import assert from "node:assert/strict";
import {
  GITHUB_ISSUES_BASE_URL,
  formatGithubIssue,
  validateGithubIssuePayload,
} from "../src/utils/githubIssue";

test("GitHub issue validation accepts valid bug payload and formats markdown + newIssueUrl", () => {
  const result = validateGithubIssuePayload({
    issueType: "bug",
    title: "  Clarification step resets selected return date\r\n ",
    description:
      "When selecting a return date and clicking send, the clarification panel flickers.",
    stepsToReproduce: "1. Enter incomplete prompt\n2. Fill return date\n3. Click Send",
    expectedBehavior: "Keep selected date cleanly until response completes.",
    reporterName: "Traveler One",
    reporterContact: "@traveler1",
    context: {
      activeView: "discover",
      planningStatus: "awaiting_clarification",
      destination: "Tokyo",
      threadId: "user_999",
    },
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(
    result.data.title,
    "Clarification step resets selected return date",
  );
  assert.equal(result.data.issueType, "bug");

  const formatted = formatGithubIssue(result.data);
  assert.equal(
    formatted.title,
    "[Bug] Clarification step resets selected return date",
  );
  assert.deepEqual(formatted.labels, ["bug"]);
  assert.ok(formatted.body.includes("### Bug Report"));
  assert.ok(formatted.body.includes("### Steps to Reproduce"));
  assert.ok(formatted.body.includes("### Expected Behavior"));
  assert.ok(formatted.body.includes("`user_999`"));
  assert.ok(formatted.newIssueUrl.startsWith(`${GITHUB_ISSUES_BASE_URL}/new?`));
});

test("GitHub issue validation preserves custom [Tag] prefix and rejects invalid inputs", () => {
  const customPrefix = validateGithubIssuePayload({
    issueType: "enhancement",
    title: "[UI] Add map fullscreen toggle",
    description: "It would be nice to expand the Day Interactive Route Map.",
  });
  assert.equal(customPrefix.ok, true);
  if (customPrefix.ok) {
    const formatted = formatGithubIssue(customPrefix.data);
    assert.equal(formatted.title, "[UI] Add map fullscreen toggle");
    assert.deepEqual(formatted.labels, ["enhancement"]);
  }

  const badType = validateGithubIssuePayload({
    issueType: "unknown",
    title: "Valid title here",
    description: "Valid description here for testing.",
  });
  assert.equal(badType.ok, false);

  const shortTitle = validateGithubIssuePayload({
    issueType: "bug",
    title: "Hi",
    description: "Valid description here for testing.",
  });
  assert.equal(shortTitle.ok, false);

  const shortDesc = validateGithubIssuePayload({
    issueType: "bug",
    title: "Valid title here",
    description: "Bad",
  });
  assert.equal(shortDesc.ok, false);
});
