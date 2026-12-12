import { Video, Plus, CalendarDays } from "lucide-react";
export default function MeetingActions({ user, open }) {
  return (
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
  );
}
