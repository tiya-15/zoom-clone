import { test } from "node:test";
import assert from "node:assert/strict";
import { setImmediate as flush } from "node:timers/promises";
import { createSession } from "../features/room/session.mjs";
import { base } from "../shared/http.mjs";

function setup(t) {
  const sent = [],
    exits = [],
    roster = [],
    patches = [],
    errors = [],
    peers = [];
  let socket;
  function replace(name, value) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old);
      else delete globalThis[name];
    });
  }
  replace(
    "WebSocket",
    class {
      constructor(url) {
        this.url = url;
        this.readyState = 1;
        socket = this;
      }
      send(data) {
        sent.push(JSON.parse(data));
      }
      close() {
        this.readyState = 3;
      }
    },
  );
  replace(
    "MediaStream",
    class {
      tracks = [];
      addTrack(track) {
        this.tracks.push(track);
      }
      removeTrack(track) {
        this.tracks = this.tracks.filter((t) => t !== track);
      }
      getTracks() {
        return this.tracks;
      }
      getAudioTracks() {
        return this.tracks.filter((t) => t.kind === "audio");
      }
    },
  );
  replace(
    "RTCPeerConnection",
    class {
      constructor() {
        peers.push(this);
      }
      addTransceiver() {
        return { sender: { replaceTrack: async () => {} } };
      }
      async setLocalDescription() {
        this.localDescription = { type: "offer" };
      }
      close() {
        this.closed = true;
      }
    },
  );
  const session = createSession(
    { name: "A & B", code: "12345678901" },
    {
      onExit: (reason) => exits.push(reason),
      onRoster: (m) => roster.push(m),
      onError: (e) => errors.push(e),
      onPatch: (id, data) => patches.push([id, data]),
    },
  );
  const emit = (msg) => socket.onmessage({ data: JSON.stringify(msg) });
  return {
    session,
    socket,
    sent,
    exits,
    roster,
    patches,
    errors,
    peers,
    emit,
    replace,
  };
}
const welcome = {
  type: "welcome",
  id: 1,
  host: 1,
  peers: [{ id: 1 }, { id: 2 }],
};

test("newcomer offers once, handles roster updates and closes departed peers", async (t) => {
  const { socket, emit, session, sent, peers, roster, patches, errors } =
    setup(t);
  assert.equal(
    socket.url,
    base.replace(/^http/, "ws") + "/room/12345678901?name=A%20%26%20B",
  );
  emit(welcome);
  emit({ type: "join", id: 3 });
  emit({ type: "audio", id: 2, muted: true });
  emit({ type: "leave", id: 2, host: 1 });
  await flush();
  assert.deepEqual(errors, []);
  assert.deepEqual(sent, [
    { type: "signal", to: 2, data: { description: { type: "offer" } } },
  ]);
  assert.deepEqual(
    roster.map((m) => m.type),
    ["welcome", "join", "leave"],
  );
  assert.deepEqual(patches, [[2, { muted: true }]]);
  assert.equal(peers[0].closed, true);
  session.dispose();
  assert.equal(socket.readyState, 3);
});

test("ICE waits for the remote description, while ended bypasses pending work", async (t) => {
  const { emit, peers, session, exits, socket, errors } = setup(t);
  emit(welcome);
  await flush();
  const pc = peers[0],
    events = [];
  const gate = Promise.withResolvers();
  pc.setRemoteDescription = async () => {
    events.push("SDP");
    await gate.promise;
  };
  pc.addIceCandidate = async () => events.push("ICE");
  const signal = (data) => emit({ type: "signal", id: 2, data });
  signal({ description: { type: "answer" } });
  signal({ candidate: {} });
  await flush();
  assert.deepEqual(events, ["SDP"]);
  gate.resolve();
  await flush();
  assert.deepEqual(events, ["SDP", "ICE"]);
  const pending = Promise.withResolvers();
  pc.setRemoteDescription = () => pending.promise;
  signal({ description: { type: "answer" } });
  await flush();
  emit({ type: "ended" });
  socket.onclose({ code: 1006 });
  assert.deepEqual(exits, ["Meeting ended"]);
  session.dispose();
  pending.resolve();
  await flush();
  assert.equal(pc.closed, true);
  assert.deepEqual(errors, []);
});

test("mute all disables the mic and leave stops even late camera capture", async (t) => {
  const { session, emit, sent, replace } = setup(t);
  const mic = {
    kind: "audio",
    enabled: true,
    stop() {
      this.stopped = true;
    },
  };
  const camera = {
    kind: "video",
    stop() {
      this.stopped = true;
    },
  };
  const request = Promise.withResolvers();
  replace("navigator", {
    mediaDevices: {
      getUserMedia: async ({ audio }) =>
        audio ? { getTracks: () => [mic] } : request.promise,
    },
  });
  await session.toggleDevice("audio");
  emit({ type: "mute" });
  await flush();
  assert.equal(mic.enabled, false);
  assert.deepEqual(sent, [
    { type: "audio", muted: false },
    { type: "audio", muted: true },
  ]);
  const capture = session.toggleDevice("video");
  session.dispose();
  request.resolve({ getTracks: () => [camera] });
  await capture;
  assert.ok(mic.stopped && camera.stopped);
});

for (const [code, reason] of [
  [4001, "Host removed you"],
  [4002, "Meeting ended"],
  [1006, "Meeting disconnected"],
]) {
  test("socket close " + code, (t) => {
    const { socket, exits, session } = setup(t);
    socket.onclose({ code });
    assert.deepEqual(exits, [reason]);
    session.dispose();
  });
}
