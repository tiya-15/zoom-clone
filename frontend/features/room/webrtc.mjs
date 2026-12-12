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

  async function handleSignal(id, data) {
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
  return { connect, describe, handleSignal };
}
