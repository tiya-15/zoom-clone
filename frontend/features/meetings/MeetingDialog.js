import { useState } from "react";
import FormDialog from "@/shared/FormDialog";
import { copy, format, invite } from "@/shared/invitations.mjs";
import { enterMeeting, scheduleMeeting } from "./service.mjs";
import ScheduleFields from "./ScheduleFields";

const submitLabels = {
  "New Meeting": "Start meeting",
  "Join Meeting": "Join",
  "Schedule Meeting": "Schedule",
};

export default function MeetingDialog({
  title,
  initialCode,
  user,
  onEnter,
  onScheduled,
  close,
  notify,
}) {
  const [busy, setBusy] = useState(false);
  const joining = title === "Join Meeting";
  const scheduling = title === "Schedule Meeting";

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      if (scheduling) {
        const meeting = await scheduleMeeting(fields);
        onScheduled(meeting.code);
      } else {
        const meeting = await enterMeeting(
          fields.name,
          joining ? fields.code : undefined,
        );
        onEnter(meeting);
      }
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (title === "Meeting Scheduled")
    return (
      <FormDialog title={title} close={close}>
        <p>Meeting ID: {format(initialCode)}</p>
        <input readOnly value={invite(initialCode)} />
        <button
          type="button"
          className="primary"
          onClick={async () => notify(await copy(initialCode))}
        >
          Copy invitation
        </button>
      </FormDialog>
    );

  return (
    <FormDialog title={title} close={close} onSubmit={submit}>
      {scheduling ? (
        <ScheduleFields />
      ) : (
        <>
          {joining && (
            <label>
              Meeting ID or invite link
              <input required name="code" defaultValue={initialCode} />
            </label>
          )}
          <label>
            Your name
            <input
              required
              name="name"
              defaultValue={user.name}
              maxLength={100}
            />
          </label>
          <p>Microphone and camera will be off when you join.</p>
        </>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "Please wait…" : submitLabels[title]}
      </button>
    </FormDialog>
  );
}
