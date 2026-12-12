"use client";

import { useState, useEffect } from "react";
import {
  House,
  Video,
  CalendarDays,
  Plus,
  Settings,
  X,
  Search,
} from "lucide-react";
import { api, format, copy, invite } from "./api";
import ScheduleFields from "./ScheduleFields";
import Account from "./Account";
import Meetings from "./Meetings";
import Room from "./Room";

export default function Home() {
  const [user, setUser] = useState({ name: "Tiya", demo: true });
  const [items, setItems] = useState([]);
  const [dialog, show] = useState("");
  const [room, enter] = useState(null);
  const [notice, tell] = useState("");
  const [query, search] = useState("");
  const [tab, select] = useState("Home");
  const [busy, wait] = useState(false);
  const [code, setCode] = useState("");

  useEffect(() => {
    api("/auth/me")
      .then(setUser)
      .catch((error) => tell(error.message));
    const id = new URLSearchParams(location.search).get("join");
    if (!id) return;
    const timer = setTimeout(() => {
      setCode(id);
      show("Join Meeting");
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (room) return;
    const refresh = () =>
      api("/meetings")
        .then(setItems)
        .catch(() => tell("Cannot load meetings. Check the API connection."));
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, [room]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => tell(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function open(title, id = "") {
    setCode(id);
    show(title);
    tell("");
  }
  function close() {
    show("");
    history.replaceState(null, "", "/");
  }
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    wait(true);
    try {
      if (dialog === "Schedule Meeting") {
        fields.scheduled_at = new Date(fields.scheduled_at).toISOString();
        const meeting = await api("/meetings", fields);
        setItems(await api("/meetings"));
        open("Meeting Scheduled", meeting.code);
      } else {
        let id = code.trim().replace(/\s/g, "");
        if (id.includes("://")) id = new URL(id).searchParams.get("join");
        if (dialog === "Join Meeting" && !/^\d{11}$/.test(id))
          throw Error("Enter an 11-digit meeting ID or invitation link");
        if (!fields.name.trim()) throw Error("Enter your name");
        const meeting =
          dialog === "New Meeting"
            ? await api("/instant", {})
            : await api("/meetings/" + id);
        close();
        history.replaceState(null, "", invite(meeting.code));
        enter({ ...meeting, name: fields.name.trim() });
      }
    } catch (error) {
      tell(error.message);
    } finally {
      wait(false);
    }
  }
  if (room)
    return (
      <Room
        room={room}
        leave={(message) => {
          close();
          enter(null);
          tell(message);
        }}
      />
    );

  return (
    <>
      <header>
        <b>
          zoom <span>Workplace</span>
        </b>
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Search meetings"
            placeholder="Search meetings"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button aria-label="Settings" onClick={() => open("Settings")}>
          <Settings />
        </button>
        {user.demo && (
          <button className="login" onClick={() => open("Profile")}>
            Log in
          </button>
        )}
        <button
          className="avatar"
          title={user.name}
          onClick={() => open("Profile")}
        >
          {user.name[0].toUpperCase()}
        </button>
      </header>
      <div className="shell">
        <nav>
          {[
            ["Home", House],
            ["Meetings", Video],
            ["Calendar", CalendarDays],
          ].map(([label, Icon]) => (
            <button
              key={label}
              className={tab === label ? "selected" : ""}
              onClick={() => select(label)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <main className={tab === "Home" ? "home" : ""}>
          {tab === "Home" && (
            <section className="actions">
              <h1>Welcome, {user.name}</h1>
              <div>
                {[
                  ["New Meeting", Video],
                  ["Join Meeting", Plus],
                  ["Schedule Meeting", CalendarDays],
                ].map(([title, Icon]) => (
                  <button key={title} onClick={() => open(title)}>
                    <i>
                      <Icon
                        size={34}
                        fill={title === "New Meeting" ? "white" : "none"}
                      />
                    </i>
                    {title}
                  </button>
                ))}
              </div>
            </section>
          )}
          <Meetings
            items={items}
            query={query}
            tab={tab}
            open={open}
            tell={tell}
          />
        </main>
      </div>
      {dialog === "Profile" && <Account user={user} close={close} />}
      {dialog && dialog !== "Profile" && (
        <div className="overlay">
          <form role="dialog" aria-label={dialog} onSubmit={submit}>
            <button
              type="button"
              aria-label="Close"
              className="close"
              onClick={close}
            >
              <X size={19} />
            </button>
            <h2>{dialog}</h2>
            {dialog === "Settings" ? (
              <p>
                Camera and microphone start off. Use the meeting toolbar to
                enable them.
              </p>
            ) : dialog === "Meeting Scheduled" ? (
              <>
                <p>Meeting ID: {format(code)}</p>
                <input readOnly value={invite(code)} />
                <button
                  type="button"
                  className="primary"
                  onClick={async () => tell(await copy(code))}
                >
                  Copy invitation
                </button>
              </>
            ) : (
              <>
                {dialog === "Schedule Meeting" ? (
                  <>
                    <ScheduleFields />
                  </>
                ) : (
                  <>
                    {dialog === "Join Meeting" && (
                      <label>
                        Meeting ID or invite link
                        <input
                          required
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                        />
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
                  {busy
                    ? "Please wait…"
                    : dialog === "New Meeting"
                      ? "Start meeting"
                      : dialog === "Join Meeting"
                        ? "Join"
                        : "Schedule"}
                </button>
              </>
            )}
          </form>
        </div>
      )}
      {notice && <output>{notice}</output>}
    </>
  );
}
