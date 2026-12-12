import { ArrowRightLeft, X } from "lucide-react";
export default function ProfileMenu({ user, close, onSwitch }) {
  return (
    <div className="profile-backdrop" onClick={close}>
      <section
        className="profile-menu"
        role="dialog"
        aria-label="Profile"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
      >
        <div className="identity">
          <span className="avatar">{user.name[0]}</span>
          <div>
            <strong>{user.name}</strong>
            <p>Available</p>
          </div>
          <button aria-label="Close" onClick={close} autoFocus>
            <X size={17} />
          </button>
        </div>
        <button className="switch" onClick={onSwitch}>
          <ArrowRightLeft size={17} /> Switch account
        </button>
      </section>
    </div>
  );
}
