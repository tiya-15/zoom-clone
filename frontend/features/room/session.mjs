import { base } from "../../shared/http.mjs";
import { createMediaHandlers } from "./webrtc.mjs";

const closeReasons = { 4001: "Host removed you", 4002: "Meeting ended" };

// A single session owns every browser resource for one room.
export function createSession(room, { onRoster, onPatch, onExit, onError }) {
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

  const { connect, describe, handleSignal } = createMediaHandlers(
    local,
    peers,
    send,
    onPatch,
    onError,
  );

  async function receive(msg) {
    switch (msg.type) {
      case "welcome":
        onRoster(msg, local);
        for (const peer of msg.peers) {
          if (!alive) return;
          if (peer.id !== msg.id)
            await describe(connect(peer.id, true), peer.id);
        }
        break;
      case "join":
        onRoster(msg);
        break;
      case "leave":
        peers.get(msg.id)?.pc.close();
        peers.delete(msg.id);
        onRoster(msg);
        break;
      case "audio":
        onPatch(msg.id, { muted: msg.muted });
        break;
      case "mute":
        local.getAudioTracks().forEach((track) => (track.enabled = false));
        send({ type: "audio", muted: true });
        break;
      case "signal":
        await handleSignal(msg.id, msg.data);
        break;
    }
  }

  function exit(reason) {
    if (!alive) return;
    alive = false;
    onExit(reason);
  }

  // Queue ICE after SDP. A terminal event must never wait for negotiation.
  let queue = Promise.resolve();
  socket.onmessage = (event) => {
    if (!alive) return;
    const message = JSON.parse(event.data);
    if (message.type === "ended") return exit("Meeting ended");
    queue = queue
      .then(() => alive && receive(message))
      .catch(() => {
        if (alive) onError("Could not connect to a participant");
      });
  };
  socket.onclose = (event) =>
    exit(closeReasons[event.code] || "Meeting disconnected");

  function dispose() {
    alive = false;
    socket.close();
    peers.forEach(({ pc }) => pc.close());
    local.getTracks().forEach((track) => track.stop());
  }

  async function toggleDevice(kind) {
    let track = local.getTracks().find((t) => t.kind === kind);
    if (!track) {
      const stream = await navigator.mediaDevices.getUserMedia({
        [kind]: true,
      });
      track = stream.getTracks()[0];
      if (!alive) {
        track.stop();
        return;
      }
      local.addTrack(track);
    } else if (kind === "video") {
      local.removeTrack(track);
      track.stop();
      track = null;
    } else {
      track.enabled = !track.enabled;
    }
    if (kind === "audio") send({ type: "audio", muted: !track.enabled });
    for (const { senders } of peers.values())
      await senders[kind]?.replaceTrack(track);
    return Boolean(track);
  }

  return { send, toggleDevice, dispose };
}
