import { X } from "lucide-react";

export default function FormDialog({
  title,
  label = title,
  close,
  onSubmit,
  children,
  iconSize = 19,
}) {
  return (
    <div className="overlay">
      <form role="dialog" aria-label={label} onSubmit={onSubmit}>
        <button
          type="button"
          aria-label="Close"
          className="close"
          onClick={close}
        >
          <X size={iconSize} />
        </button>
        <h2>{title}</h2>
        {children}
      </form>
    </div>
  );
}
