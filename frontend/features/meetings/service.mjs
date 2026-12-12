import { api } from "../../shared/http.mjs";
import { parseMeetingId } from "../../shared/invitations.mjs";

export const listMeetings = (signal) => api("/meetings", undefined, signal);

export function scheduleMeeting(fields) {
  return api("/meetings", {
    ...fields,
    scheduled_at: new Date(fields.scheduled_at).toISOString(),
  });
}

export async function enterMeeting(name, input) {
  const code = input === undefined ? null : parseMeetingId(input);
  if (!name.trim()) throw Error("Enter your name");
  const meeting = code
    ? await api("/meetings/" + code)
    : await api("/instant", {});
  return { ...meeting, name: name.trim() };
}
