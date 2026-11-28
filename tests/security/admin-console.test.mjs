import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  canTransition,
  cleanQuery,
  consoleHref,
  consoleReturn,
  enrollmentStatuses,
  isEnrollmentStatus,
  isReviewDecision,
  nextEnrollmentStatuses,
  pageParam,
  pageRange,
  PAGE_SIZE,
  pickFilter,
  requestFilters,
  submissionStatusesFor,
  transitionLabel,
  withFlags,
} from "../../lib/admin-rules.ts";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const pagesIn = (dir) =>
  readdirSync(new URL(`../../${dir}`, import.meta.url), { recursive: true })
    .map(String)
    .filter((name) => name.endsWith("page.tsx"))
    .map((name) => `${dir}/${name}`);

test("enrollment transitions follow the table and reject everything else", () => {
  assert.equal(canTransition("pending", "active"), true);
  assert.equal(canTransition("pending", "cancelled"), true);
  assert.equal(canTransition("active", "completed"), true);
  assert.equal(canTransition("cancelled", "active"), true);
  for (const [from, to] of [["pending", "completed"], ["active", "pending"], ["completed", "cancelled"], ["active", "active"], ["pending", "pending"]]) {
    assert.equal(canTransition(from, to), false, `${from} -> ${to}`);
  }
  for (const bad of [undefined, null, "", "ACTIVE", "active ", 1, {}, ["active"]]) {
    assert.equal(canTransition(bad, "active"), false);
    assert.equal(canTransition("pending", bad), false);
    assert.equal(isEnrollmentStatus(bad), false);
  }
});

test("every allowed transition has a readable button label", () => {
  for (const from of enrollmentStatuses) {
    for (const to of nextEnrollmentStatuses(from)) {
      const label = transitionLabel(from, to);
      assert.notEqual(label, to, `${from} -> ${to} has no label`);
      assert.match(label, /[А-Яа-я]/);
    }
  }
});

test("review decisions cannot send a work back to the submitted state", () => {
  assert.equal(isReviewDecision("submitted"), false);
  for (const ok of ["reviewing", "revision_requested", "accepted"]) assert.equal(isReviewDecision(ok), true);
  assert.equal(isReviewDecision("accepted; drop table"), false);
  assert.deepEqual(submissionStatusesFor("open"), ["submitted", "reviewing"]);
  assert.equal(submissionStatusesFor("all"), null);
});

test("return address after an action stays inside the console", () => {
  for (const good of ["/admin", "/admin/requests", "/admin/requests?status=pending&page=2", "/admin/students?q=%D0%90%D0%BD%D0%BD%D0%B0%20%D0%98", "/admin/reviews?filter=open"]) {
    assert.equal(consoleReturn(good, "/x"), good);
  }
  for (const bad of ["//evil.example", "https://evil.example/admin", "/admin/../dashboard", "/admin/other", "/adminx", "javascript:alert(1)", "/admin\n/requests", "/admin?next=//x y", "", null, undefined, 5, ["/admin"]]) {
    assert.equal(consoleReturn(bad, "/x"), "/x", String(bad));
  }
  assert.equal(consoleReturn("nope"), "/admin");
});

test("flags replace the previous result and keep the other parameters", () => {
  assert.equal(withFlags("/admin/requests?status=active&done=status", { error: "missing" }), "/admin/requests?status=active&error=missing");
  assert.equal(withFlags("/admin", { done: "enrolled" }), "/admin?done=enrolled");
});

test("addresses with a Cyrillic search still pass the return check", () => {
  const href = consoleHref("/admin/students", { q: "Анна Иванова", page: 3, empty: "", none: undefined });
  assert.equal(href, "/admin/students?q=%D0%90%D0%BD%D0%BD%D0%B0%20%D0%98%D0%B2%D0%B0%D0%BD%D0%BE%D0%B2%D0%B0&page=3");
  assert.equal(consoleReturn(href, "/x"), href);
  const longest = consoleHref("/admin/students", { q: "Я".repeat(60), page: 999 });
  assert.equal(consoleReturn(longest, "/x"), longest);
});

test("search text cannot carry filter or pattern syntax", () => {
  assert.equal(cleanQuery("100%_off"), "100 off");
  assert.equal(cleanQuery("a,b.c(d)\"e'f*g\\h"), "a b c d e f g h");
  assert.equal(cleanQuery("x\u0000y\n\tz"), "x y z");
  assert.equal(cleanQuery("   "), "");
  assert.equal(cleanQuery("я".repeat(200)).length, 60);
  assert.equal(cleanQuery(["Анна", "x"]), "Анна");
  for (const bad of [undefined, null, 5, {}]) assert.equal(cleanQuery(bad), "");
});

test("page and filter parameters fall back to safe values", () => {
  for (const bad of ["0", "-1", "abc", "1e3", "1001", "99999", "", "1.5", undefined, null, [], {}]) assert.equal(pageParam(bad), 1, String(bad));
  assert.equal(pageParam("7"), 7);
  assert.equal(pageParam(["3", "9"]), 3);
  assert.deepEqual(pageRange(1), [0, PAGE_SIZE]);
  assert.deepEqual(pageRange(3), [2 * PAGE_SIZE, 3 * PAGE_SIZE]);
  assert.equal(pickFilter("bogus", requestFilters, "pending"), "pending");
  assert.equal(pickFilter("all", requestFilters, "pending"), "all");
  assert.equal(pickFilter(["active"], requestFilters, "pending"), "active");
});

test("every console page checks the role itself", () => {
  const pages = pagesIn("app/(console)");
  assert.ok(pages.length >= 6, `found ${pages.length} pages`);
  for (const file of pages) assert.match(read(file), /requireStaff\(/, `${file} does not call requireStaff`);
  assert.match(read("app/(console)/admin/layout.tsx"), /requireStaff\(/);
});

test("every staff action checks the role, and access changes are admin only", () => {
  const source = read("app/actions/staff.ts");
  const bodies = source.split(/export async function /).slice(1);
  assert.ok(bodies.length >= 3);
  for (const body of bodies) {
    const name = body.slice(0, body.indexOf("("));
    assert.match(body, /requireStaff\(/, `${name} does not call requireStaff`);
    if (name === "activateEnrollment" || name === "setEnrollmentStatus") assert.match(body, /requireStaff\(\{ admin: true \}\)/, `${name} must be admin only`);
  }
  assert.doesNotMatch(source, /formData\.get\("(?:role|mentor_id|author_id|user_id)"\)/, "identity must come from the session");
  assert.match(source, /canTransition\(/);
  assert.match(source, /\.eq\("status", current\.status\)/, "status change must be guarded against a stale view");
});

test("role comes from app_metadata only and the console is hidden from search", () => {
  const admin = read("lib/admin.ts");
  assert.match(admin, /app_metadata\?\.role/);
  assert.doesNotMatch(admin, /user_metadata/);
  assert.match(read("app/(console)/layout.tsx"), /index: false/);
  assert.match(read("app/robots.ts"), /"\/admin"/);
});

test("console output never injects raw markup or echoes the address", () => {
  for (const file of [...pagesIn("app/(console)"), "components/console-parts.tsx", "components/console-notice.tsx", "components/console-nav.tsx"]) {
    assert.doesNotMatch(read(file), /dangerouslySetInnerHTML|innerHTML/, file);
  }
  const notice = read("components/console-notice.tsx");
  assert.match(notice, /consoleNotices\.error\[error\]/);
  assert.doesNotMatch(notice, /\{error\}|\{done\}/, "notice must print table text, not the parameter");
});

test("decision, grant and review forms block a second click while sending", () => {
  const button = read("components/submit-button.tsx");
  assert.match(button, /useFormStatus\(\)/);
  assert.match(button, /disabled=\{pending\}/);
  for (const file of ["components/console-parts.tsx", "app/(console)/admin/students/page.tsx", "app/(console)/admin/reviews/page.tsx"]) {
    const source = read(file);
    assert.match(source, /<SubmitButton/, `${file} does not use SubmitButton`);
    assert.doesNotMatch(source, /action=\{(?:setEnrollmentStatus|activateEnrollment|reviewSubmission)\}[\s\S]*?<button type="submit"/, `${file} has a plain submit button in an action form`);
  }
});

test("the console shell is rendered per request, never at build time", () => {
  assert.match(read("app/(console)/admin/layout.tsx"), /export const dynamic = "force-dynamic"/);
});
