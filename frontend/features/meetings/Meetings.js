import { useEffect, useState } from "react";
import { CalendarDays, History } from "lucide-react";
import MeetingRow from "./MeetingRow";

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
  const searchTerm = query.toLowerCase().replace(/(\d) +/g, "$1");
  const filtered = items.filter((m) =>
    (m.title + m.code).toLowerCase().includes(searchTerm),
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
              <MeetingRow key={m.code} meeting={m} open={open} tell={tell} />
            ))}
          </article>
        ),
      )}
    </section>
  );
}
