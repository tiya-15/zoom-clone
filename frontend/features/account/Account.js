import { useState } from "react";
import { authenticate, logout } from "./service.mjs";
import FormDialog from "@/shared/FormDialog";
import ProfileMenu from "./ProfileMenu";

export default function Account({ user, close }) {
  const [switching, setSwitching] = useState(false);
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      if (user.demo) await authenticate(fields, signup);
      else await logout();
      // Reload to clear the previous account's meeting list.
      location.reload();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (user.demo && !switching) {
    return (
      <ProfileMenu
        user={user}
        close={close}
        onSwitch={() => setSwitching(true)}
      />
    );
  }

  const title = signup ? "Sign up" : "Log in";
  return (
    <FormDialog
      title={user.demo ? title : user.name}
      label="Account"
      iconSize={24}
      close={close}
      onSubmit={submit}
    >
      {user.demo ? (
        <>
          {signup && (
            <label>
              Display name
              <input name="name" required maxLength={100} autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              name="email"
              required
              maxLength={150}
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              required
              minLength={8}
              maxLength={128}
              placeholder="At least 8 characters"
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          <button className="primary" disabled={busy}>
            {title}
          </button>
          <button
            type="button"
            onClick={() => {
              setSignup(!signup);
              setError("");
            }}
          >
            {signup ? "Already registered? Log in" : "New here? Sign up"}
          </button>
          <button type="button" onClick={close}>
            Continue as Tiya
          </button>
        </>
      ) : (
        <>
          <p>{user.email}</p>
          <button className="primary" disabled={busy}>
            Log out
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </FormDialog>
  );
}
