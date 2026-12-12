// Only the newcomer creates offers. Existing participants answer them.
export function createMediaHandlers(local, peers, send, update, tell) {
  function connect(id, caller) {
    const servers = [{ urls: "stun:stun.l.google.com:19302" }];
    if (process.env.NEXT_PUBLIC_TURN_URL)
      servers.push({
        urls: process.env.NEXT_PUBLIC_TURN_URL,
        username: process.env.NEXT_PUBLIC_TURN_USER,
        credential: process.env.NEXT_PUBLIC_TURN_PASSWORD,
      });
    const pc = new RTCPeerConnection({ iceServers: servers });
    const remote = new MediaStream();
    const senders = {};
    peers.set(id, { pc, senders });
    pc.ontrack = ({ track }) => {
      remote.addTrack(track);
      update(id, { stream: remote });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed")
        tell("Media connection failed. Check network or TURN settings.");
    };
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) send({ type: "signal", to: id, data: { candidate } });
    };
    if (caller) {
      for (const kind of ["audio", "video"]) {
        const track = local.getTracks().find((t) => t.kind === kind);
        senders[kind] = pc.addTransceiver(track || kind, {
          direction: "sendrecv",
        }).sender;
      }
    }
    return pc;
  }
  async function describe(pc, to) {
    await pc.setLocalDescription();
    send({ type: "signal", to, data: { description: pc.localDescription } });
  }
  return { connect, describe };
}
