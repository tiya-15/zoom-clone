// On Render the page, API and WebSocket share one origin.
export const base =
  process.env.NEXT_PUBLIC_SINGLE_SERVICE === "1" && typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
export const invite = (code) => location.origin + "/?join=" + code;
export const format = (code) => code.replace(/^(...)(....)(....)$/, "$1 $2 $3");

export async function api(path, body) {
  const token = sessionStorage.getItem("token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;

  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers,
    body: JSON.stringify(body),
  });
  if (response.status === 401 && token && path !== "/auth/login") {
    sessionStorage.removeItem("token");
    location.reload();
    throw Error("Session expired");
  }
  const data = await response.json();
  if (!response.ok)
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : data.detail?.[0]?.msg || "Check the meeting details",
    );
  return data;
}

export async function copy(code) {
  try {
    await navigator.clipboard.writeText(invite(code));
    return "Invitation link copied";
  } catch {
    window.prompt("Copy invitation link", invite(code));
    return "";
  }
}
