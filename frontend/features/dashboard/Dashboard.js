"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import FormDialog from "@/shared/FormDialog";
import { invite } from "@/shared/invitations.mjs";
import { demoUser, loadProfile } from "@/features/account/service.mjs";
import Account from "@/features/account/Account";
import Meetings from "@/features/meetings/Meetings";
import MeetingDialog from "@/features/meetings/MeetingDialog";
import { useMeetings } from "@/features/meetings/useMeetings";
import Header from "./Header";
import Navigation from "./Navigation";
import MeetingActions from "./MeetingActions";

const Room = dynamic(() => import("@/features/room/Room"));

export default function Dashboard() {
  const [user, setUser] = useState(demoUser);
  const [room, setRoom] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [notice, notify] = useState("");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("Home");
  const { items, refresh } = useMeetings(!room, notify);

  useEffect(() => {
    const request = new AbortController();
    loadProfile(request.signal)
      .then(setUser)
      .catch((error) => {
        if (!request.signal.aborted) notify(error.message);
      });
    const code = new URLSearchParams(location.search).get("join");
    const timer =
      code && setTimeout(() => setDialog({ title: "Join Meeting", code }), 0);
    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function open(title, code = "") {
    setDialog({ title, code });
    notify("");
  }

  function close() {
    setDialog(null);
    history.replaceState(null, "", "/");
  }

  function enter(meeting) {
    setDialog(null);
    history.replaceState(null, "", invite(meeting.code));
    setRoom(meeting);
  }

  function leave(message) {
    close();
    setRoom(null);
    notify(message);
  }

  if (room) return <Room room={room} leave={leave} />;

  return (
    <>
      <Header
        user={user}
        query={query}
        search={setQuery}
        open={open}
        dialog={dialog?.title}
      />
      <div className="shell">
        <Navigation tab={tab} select={setTab} />
        <main className={tab === "Home" ? "home" : ""}>
          {tab === "Home" && <MeetingActions user={user} open={open} />}
          <Meetings
            items={items}
            query={query}
            tab={tab}
            open={open}
            tell={notify}
          />
        </main>
      </div>
      {dialog?.title === "Profile" && <Account user={user} close={close} />}
      {dialog?.title === "Settings" && (
        <FormDialog title="Settings" close={close}>
          <p>
            Camera and microphone start off. Use the meeting toolbar to enable
            them.
          </p>
        </FormDialog>
      )}
      {dialog && !["Profile", "Settings"].includes(dialog.title) && (
        <MeetingDialog
          key={dialog.title}
          title={dialog.title}
          initialCode={dialog.code}
          user={user}
          close={close}
          notify={notify}
          onEnter={enter}
          onScheduled={(code) => {
            open("Meeting Scheduled", code);
            refresh();
          }}
        />
      )}
      {notice && <output>{notice}</output>}
    </>
  );
}
