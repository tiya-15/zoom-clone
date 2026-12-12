import { useEffect, useRef, useState, useEffectEvent } from "react";
import { createSession } from "./session.mjs";

export function useRoom(room, leave) {
  const [people, setPeople] = useState([]);
  const [me, setMe] = useState(null);
  const [host, setHost] = useState(null);
  const [message, tell] = useState("Connecting…");
  const [video, setVideo] = useState(false);
  const [pending, setPending] = useState(false);
  const session = useRef(null);
  const exit = useEffectEvent(leave);
  const muted = people.find((p) => p.id === me)?.muted ?? true;
  const admin = me && host === me;

  useEffect(() => {
    function onPatch(id, patch) {
      setPeople((list) =>
        list.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      );
    }
    function onRoster(msg, local) {
      const { id } = msg;
      if (msg.type === "welcome") {
        tell("");
        setMe(id);
        setHost(msg.host);
        setPeople(
          msg.peers.map((p) => (p.id === id ? { ...p, stream: local } : p)),
        );
      } else if (msg.type === "join") {
        setPeople((list) =>
          list.some((p) => p.id === id) ? list : [...list, msg],
        );
      } else if (msg.type === "leave") {
        setPeople((list) => list.filter((p) => p.id !== id));
        setHost(msg.host);
      }
    }

    const connection = createSession(room, {
      onRoster,
      onPatch,
      onExit: (reason) => exit(reason),
      onError: tell,
    });
    session.current = connection;
    return () => {
      session.current = null;
      connection.dispose();
    };
  }, [room]);

  async function switchDevice(kind) {
    const current = session.current;
    if (!current || pending) return;
    setPending(true);
    try {
      const enabled = await current.toggleDevice(kind);
      if (session.current !== current) return;
      if (kind === "video") setVideo(enabled);
      tell("");
    } catch {
      tell("Check device permissions and use HTTPS or localhost.");
    } finally {
      setPending(false);
    }
  }
  function send(data) {
    session.current?.send(data);
  }
  return {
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
  };
}
