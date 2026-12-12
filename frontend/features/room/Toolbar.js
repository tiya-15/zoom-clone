import { Mic, MicOff, Video, VideoOff, Users, Link2 } from "lucide-react";
import EndMeeting from "./EndMeeting";

export default function Toolbar({
  count,
  disabled,
  muted,
  video,
  switchDevice,
  togglePanel,
  onInvite,
  onLeave,
  admin,
  send,
}) {
  return (
    <footer>
      <button disabled={disabled} onClick={() => switchDevice("audio")}>
        {muted ? <MicOff /> : <Mic />}
        {muted ? "Unmute" : "Mute"}
      </button>
      <button disabled={disabled} onClick={() => switchDevice("video")}>
        {video ? <Video /> : <VideoOff />}
        {video ? "Stop video" : "Start video"}
      </button>
      <button onClick={togglePanel}>
        <Users />
        Participants ({count})
      </button>
      <button onClick={onInvite}>
        <Link2 />
        Invite
      </button>
      <button className="red" onClick={onLeave}>
        Leave
      </button>
      {admin && <EndMeeting onEnd={() => send({ type: "end" })} />}
    </footer>
  );
}
