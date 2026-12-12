export const invite = (code) => location.origin + "/?join=" + code;
export const format = (code) => code.replace(/^(...)(....)(....)$/, "$1 $2 $3");

export async function copy(code) {
  try {
    await navigator.clipboard.writeText(invite(code));
    return "Invitation link copied";
  } catch {
    window.prompt("Copy invitation link", invite(code));
    return "";
  }
}

export function parseMeetingId(input) {
  let code = input.trim().replace(/\s/g, "");
  if (code.includes("://")) code = new URL(code).searchParams.get("join");
  if (!/^\d{11}$/.test(code))
    throw Error("Enter an 11-digit meeting ID or invitation link");
  return code;
}
