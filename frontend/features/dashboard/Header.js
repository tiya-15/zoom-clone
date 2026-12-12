import { Search, Settings } from "lucide-react";
export default function Header({ user, query, search, open, dialog }) {
  return (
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
      <button
        className="avatar"
        title={user.name}
        aria-label={"Profile, " + user.name}
        aria-expanded={dialog === "Profile"}
        onClick={() => open("Profile")}
      >
        {user.name[0].toUpperCase()}
      </button>
    </header>
  );
}
