import { useRef } from "react";
export default function EndMeeting({ onEnd }) {
  const endDialog = useRef(null);
  return (
    <>
      <button className="red" onClick={() => endDialog.current.showModal()}>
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
          <button onClick={() => endDialog.current.close()}>Cancel</button>
          <button
            className="red"
            onClick={() => {
              endDialog.current.close();
              onEnd();
            }}
          >
            End meeting
          </button>
        </div>
      </dialog>
    </>
  );
}
