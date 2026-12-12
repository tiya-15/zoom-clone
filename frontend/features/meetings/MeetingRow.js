import { Link2 } from "lucide-react";
import { copy, format } from "@/shared/invitations.mjs";
export default function MeetingRow({ meeting, open, tell }) {
  return (
    <div className="row">
      <div>
        <small>
          {new Date(meeting.time).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}{" "}
          · {meeting.duration} min
        </small>
        <h4>{meeting.title}</h4>
        {meeting.description && <p>{meeting.description}</p>}
        <small>Meeting ID: {format(meeting.code)}</small>
      </div>
      {["active", "scheduled"].includes(meeting.status) ? (
        <>
          <button
            title="Copy invitation"
            onClick={async () => tell(await copy(meeting.code))}
          >
            <Link2 size={18} />
          </button>
          <button
            className="outline"
            onClick={() => open("Join Meeting", meeting.code)}
          >
            {meeting.status === "scheduled" ? "Start" : "Join"}
          </button>
        </>
      ) : (
        <small>Ended</small>
      )}
    </div>
  );
}
