import { MicOff } from "lucide-react";
export default function Participants({ people, host, me, admin, send }) {
  return (
    <aside>
      <h3>Participants ({people.length})</h3>
      {people.map((p) => (
        <div key={p.id}>
          {p.name} {host === p.id && "(Host)"} {p.muted && <MicOff size={15} />}
          {admin && p.id !== me && (
            <button onClick={() => send({ type: "remove", to: p.id })}>
              Remove
            </button>
          )}
        </div>
      ))}
      {admin && (
        <button className="outline" onClick={() => send({ type: "mute" })}>
          Mute all
        </button>
      )}
    </aside>
  );
}
