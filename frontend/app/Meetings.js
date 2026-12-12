import { useEffect, useState } from "react";
import { CalendarDays, History, Link2 } from "lucide-react";
import { copy, format } from "./api";

function Clock() {
  const [now, set] = useState(null);
  useEffect(() => {
    const tick = () => set(new Date());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="clock">
      <strong>
        {now?.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}
      </strong>
      {now?.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })}
    </div>
  );
}

export default function Meetings({ items, query, tab, open, tell }) {
  const filtered = items.filter((m) =>
    (m.title + m.code)
      .toLowerCase()
      .includes(query.toLowerCase().replace(/(\d) +/g, "$1")),
  );
  const groups = [
    [
      "Upcoming meetings",
      filtered.filter((m) => m.status === "scheduled"),
      CalendarDays,
    ],
    [
      "Recent meetings",
      filtered.filter((m) => m.status !== "scheduled").reverse(),
      History,
    ],
  ];
  return (
    <section className="agenda">
      {tab === "Home" ? <Clock /> : <h1>{tab}</h1>}
      {groups.map(([title, rows, Icon], index) =>
        tab === "Calendar" && index ? null : (
          <article key={title}>
            <h3>
              <Icon size={18} />
              {title}
            </h3>
            {!rows.length && <p>No {title.toLowerCase()}</p>}
            {rows.map((m) => (
              <div className="row" key={m.code}>
                <div>
                  <small>
                    {new Date(m.time).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    · {m.duration} min
                  </small>
                  <h4>{m.title}</h4>
                  {m.description && <p>{m.description}</p>}
                  <small>Meeting ID: {format(m.code)}</small>
                </div>
                {["active", "scheduled"].includes(m.status) ? (
                  <>
                    <button
                      title="Copy invitation"
                      onClick={async () => tell(await copy(m.code))}
                    >
                      <Link2 size={18} />
                    </button>
                    <button
                      className="outline"
                      onClick={() => open("Join Meeting", m.code)}
                    >
                      {m.status === "scheduled" ? "Start" : "Join"}
                    </button>
                  </>
                ) : (
                  <small>Ended</small>
                )}
              </div>
            ))}
          </article>
        ),
      )}
    </section>
  );
}
