export const base = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
export const invite = code => location.origin + "/?join=" + code;
export const format = code => code.replace(/^(...)(....)(....)$/, "$1 $2 $3");

export async function api(path, body) {
  const response = await fetch(base + path, body && {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw Error(typeof data.detail === "string" ? data.detail :
    data.detail?.[0]?.msg || "Check the meeting details");
  return data;
}

export async function copy(code) {
  try { await navigator.clipboard.writeText(invite(code)); return "Invitation link copied"; }
  catch { window.prompt("Copy invitation link", invite(code)); return ""; }
}
