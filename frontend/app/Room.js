import { createMediaHandlers } from "./webrtc";
import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Users,
  Link2,
  ShieldCheck,
} from "lucide-react";
import { base, format, copy } from "./api";

function Tile({ person, self }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.srcObject = person.stream || null;
  }, [person.stream]);
  return (
    <div className="tile">
      <strong>{person.name}</strong>
      <video ref={ref} muted={self} playsInline autoPlay />
      <span>
        {person.muted && <MicOff size={15} />}
        {person.name}
        {self ? " (You)" : ""}
      </span>
    </div>
  );
}

export default function Room({ room, leave }) {
  const [people, setPeople] = useState([]);
  const [me, setMe] = useState(null);
  const [host, setHost] = useState(null);
  const [panel, toggle] = useState(false);
  const [message, tell] = useState("Connecting…");
  const [video, setVideo] = useState(false);
  const [pending, setPending] = useState(false);
  const endDialog = useRef(null);
  const session = useRef(null);
  const exit = useRef(leave);
  const muted = people.find((p) => p.id === me)?.muted ?? true;
  const admin = me && host === me;

  useEffect(() => {
    const socket = new WebSocket(
      base.replace(/^http/, "ws") +
        "/room/" +
        room.code +
        "?name=" +
        encodeURIComponent(room.name),
    );
    const local = new MediaStream();
    const peers = new Map();
    let alive = true;
    function send(data) {
      if (socket.readyState === 1) socket.send(JSON.stringify(data));
    }
    session.current = { local, peers, send };
    function update(id, patch) {
      setPeople((list) =>
        list.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      );
    }
    const { connect, describe } = createMediaHandlers(
      local,
      peers,
      send,
      update,
      tell,
    );
    async function receive(msg) {
      const { type, id, data } = msg;
      if (type === "welcome") {
        tell("");
        setMe(id);
        setHost(msg.host);
        setPeople(
          msg.peers.map((p) => (p.id === id ? { ...p, stream: local } : p)),
        );
        for (const p of msg.peers) {
          if (p.id !== id) await describe(connect(p.id, true), p.id);
        }
      } else if (type === "join") {
        setPeople((list) =>
          list.some((p) => p.id === id) ? list : [...list, msg],
        );
      } else if (type === "leave") {
        peers.get(id)?.pc.close();
        peers.delete(id);
        setPeople((list) => list.filter((p) => p.id !== id));
        setHost(msg.host);
      } else if (type === "audio") {
        update(id, { muted: msg.muted });
      } else if (type === "mute") {
        local.getAudioTracks().forEach((track) => (track.enabled = false));
        send({ type: "audio", muted: true });
      } else if (type === "signal") {
        const pc = peers.get(id)?.pc || connect(id, false);
        if (data.description) {
          await pc.setRemoteDescription(data.description);
          if (data.description.type === "offer") {
            for (const transceiver of pc.getTransceivers()) {
              const kind = transceiver.receiver.track.kind;
              transceiver.direction = "sendrecv";
              peers.get(id).senders[kind] = transceiver.sender;
              await transceiver.sender.replaceTrack(
                local.getTracks().find((t) => t.kind === kind) || null,
              );
            }
            await describe(pc, id);
          }
        } else if (data.candidate) await pc.addIceCandidate(data.candidate);
      }
    }
    // Process descriptions before the network candidates that follow them.
    let queue = Promise.resolve();
    socket.onmessage = (e) => {
      const message = JSON.parse(e.data);
      // End immediately, even if a WebRTC negotiation is still pending.
      if (message.type === "ended" && alive) {
        alive = false;
        exit.current("Meeting ended");
        return;
      }
      queue = queue
        .then(() => alive && receive(message))
        .catch(() => tell("Could not connect to a participant"));
    };
    socket.onclose = (e) => {
      if (alive)
        exit.current(
          e.code === 4002
            ? "Meeting ended"
            : e.code === 4001
              ? "Host removed you"
              : "Meeting disconnected",
        );
    };
    return () => {
      alive = false;
      session.current = null;
      socket.close();
      peers.forEach(({ pc }) => pc.close());
      local.getTracks().forEach((track) => track.stop());
    };
  }, [room]);

  async function switchDevice(kind) {
    const current = session.current;
    const { local, peers, send } = current;
    let track = local.getTracks().find((t) => t.kind === kind);
    setPending(true);
    try {
      if (!track) {
        const stream = await navigator.mediaDevices.getUserMedia({
          [kind]: true,
        });
        track = stream.getTracks()[0];
        if (session.current !== current) {
          track.stop();
          return;
        }
        local.addTrack(track);
      } else if (kind === "video") {
        local.removeTrack(track);
        track.stop();
        track = null;
      } else track.enabled = !track.enabled;
      if (kind === "audio") send({ type: "audio", muted: !track.enabled });
      else setVideo(Boolean(track));
      for (const { senders } of peers.values())
        await senders[kind]?.replaceTrack(track);
      tell("");
    } catch {
      tell("Check device permissions and use HTTPS or localhost.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="room">
      <div className="bar">
        <ShieldCheck color="#36cf83" />
        {room.title} · {format(room.code)}
      </div>
      <div className="stage">
        <div className="grid">
          {people.map((p) => (
            <Tile key={p.id} person={p} self={p.id === me} />
          ))}
        </div>
        {panel && (
          <aside>
            <h3>Participants ({people.length})</h3>
            {people.map((p) => (
              <div key={p.id}>
                {p.name} {host === p.id && "(Host)"}{" "}
                {p.muted && <MicOff size={15} />}
                {admin && p.id !== me && (
                  <button
                    onClick={() =>
                      session.current.send({ type: "remove", to: p.id })
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            {admin && (
              <button
                className="outline"
                onClick={() => session.current.send({ type: "mute" })}
              >
                Mute all
              </button>
            )}
          </aside>
        )}
      </div>
      {message && (
        <button className="hint" onClick={() => tell("")}>
          {message}
        </button>
      )}
      <footer>
        <button disabled={!me || pending} onClick={() => switchDevice("audio")}>
          {muted ? <MicOff /> : <Mic />}
          {muted ? "Unmute" : "Mute"}
        </button>
        <button disabled={!me || pending} onClick={() => switchDevice("video")}>
          {video ? <Video /> : <VideoOff />}
          {video ? "Stop video" : "Start video"}
        </button>
        <button onClick={() => toggle(!panel)}>
          <Users />
          Participants ({people.length})
        </button>
        <button onClick={async () => tell(await copy(room.code))}>
          <Link2 />
          Invite
        </button>
        <button className="red" onClick={() => leave("You left the meeting")}>
          Leave
        </button>
        {admin && (
          <>
            <button
              className="red"
              onClick={() => endDialog.current.showModal()}
            >
              End for all
            </button>
            <dialog
              ref={endDialog}
              aria-labelledby="end-title"
              className="end-dialog"
            >
              <h2 id="end-title">End meeting for everyone?</h2>
              <p>Everyone will leave and this invite link will expire.</p>
              <div>
                <button onClick={() => endDialog.current.close()}>
                  Cancel
                </button>
                <button
                  className="red"
                  onClick={() => {
                    endDialog.current.close();
                    session.current.send({ type: "end" });
                  }}
                >
                  End meeting
                </button>
              </div>
            </dialog>
          </>
        )}
      </footer>
    </div>
  );
}
