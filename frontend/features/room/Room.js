import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { format, copy } from "@/shared/invitations.mjs";
import VideoTile from "./VideoTile";
import Participants from "./Participants";
import Toolbar from "./Toolbar";
import { useRoom } from "./useRoom";

export default function Room({ room, leave }) {
  const [panel, setPanel] = useState(false);
  const {
    people,
    me,
    host,
    admin,
    muted,
    video,
    pending,
    switchDevice,
    message,
    tell,
    send,
  } = useRoom(room, leave);
  return (
    <div className="room">
      <div className="bar">
        <ShieldCheck color="#36cf83" />
        {room.title} · {format(room.code)}
      </div>
      <div className="stage">
        <div className="grid">
          {people.map((p) => (
            <VideoTile key={p.id} person={p} self={p.id === me} />
          ))}
        </div>
        {panel && (
          <Participants
            people={people}
            me={me}
            host={host}
            admin={admin}
            send={send}
          />
        )}
      </div>
      {message && (
        <button className="hint" onClick={() => tell("")}>
          {message}
        </button>
      )}

      <Toolbar
        count={people.length}
        disabled={!me || pending}
        muted={muted}
        video={video}
        switchDevice={switchDevice}
        togglePanel={() => setPanel(!panel)}
        onInvite={async () => tell(await copy(room.code))}
        onLeave={() => leave("You left the meeting")}
        admin={admin}
        send={send}
      />
    </div>
  );
}
