import { test } from "node:test";
import assert from "node:assert/strict";
import { format, parseMeetingId } from "../shared/invitations.mjs";
import {
  enterMeeting,
  scheduleMeeting,
  listMeetings,
} from "../features/meetings/service.mjs";
import {
  authenticate,
  logout,
  loadProfile,
} from "../features/account/service.mjs";
import { base } from "../shared/http.mjs";

const code = "12345678901";
test("meeting codes round-trip through formatted IDs and invite links", () => {
  assert.equal(format(code), "123 4567 8901");
  assert.equal(parseMeetingId(format(code)), code);
  assert.equal(parseMeetingId("https://example.org/?join=" + code), code);
  for (const input of ["", "123", "https://example.org/", "1234567890X"])
    assert.throws(() => parseMeetingId(input), /11-digit/);
});

test("meeting and account services preserve HTTP contracts", async (t) => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  t.after(() => {
    delete globalThis.sessionStorage;
  });
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push([
      url.slice(base.length),
      options.method,
      options.body && JSON.parse(options.body),
      options.headers.Authorization,
    ]);
    return Response.json({ code, token: "test" });
  });
  await assert.rejects(enterMeeting("   "), /Enter your name/);
  assert.deepEqual(await enterMeeting(" Tiya "), {
    code,
    token: "test",
    name: "Tiya",
  });
  await enterMeeting("Guest", code);
  const fields = {
    title: "Demo",
    scheduled_at: "2031-02-01T12:30:00+05:30",
    description: "Test",
    duration_minutes: "30",
  };
  await scheduleMeeting(fields);
  const account = { email: "demo@example.org", password: "sample-only" };
  await authenticate(account, true);
  await loadProfile();
  await listMeetings();
  await logout();
  await authenticate(account, false);
  assert.deepEqual(requests, [
    ["/instant", "POST", {}, undefined],
    ["/meetings/" + code, "GET", undefined, undefined],
    [
      "/meetings",
      "POST",
      { ...fields, scheduled_at: "2031-02-01T07:00:00.000Z" },
      undefined,
    ],
    ["/auth/signup", "POST", account, undefined],
    ["/auth/me", "GET", undefined, "Bearer test"],
    ["/meetings", "GET", undefined, "Bearer test"],
    ["/auth/logout", "POST", {}, "Bearer test"],
    ["/auth/login", "POST", account, undefined],
  ]);
});
