import { useState } from "react";
import { X } from "lucide-react";
import { api } from "./api";

export default function Account({ user, close }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      if (user.demo) {
        const path = signup ? "/auth/signup" : "/auth/login";
        const result = await api(path, fields);
        sessionStorage.setItem("token", result.token);
      } else {
        await api("/auth/logout", {});
        sessionStorage.removeItem("token");
      }
      // Reload to clear the previous account's meeting list.
      location.reload();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const title = signup ? "Sign up" : "Log in";
  return (
    <div className="overlay">
      <form role="dialog" aria-label="Account" onSubmit={submit}>
        <button
          type="button"
          aria-label="Close"
          className="close"
          onClick={close}
        >
          <X />
        </button>
        <h2>{user.demo ? title : user.name}</h2>
        {user.demo ? (
          <>
            {signup && (
              <label>
                Display name
                <input
                  name="name"
                  required
                  maxLength={100}
                  autoComplete="name"
                />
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
      </form>
    </div>
  );
}
