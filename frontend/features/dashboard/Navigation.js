import { House, Video, CalendarDays } from "lucide-react";
export default function Navigation({ tab, select }) {
  return (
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
  );
}
