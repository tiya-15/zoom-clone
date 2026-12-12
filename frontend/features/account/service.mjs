import { api } from "../../shared/http.mjs";

export const demoUser = { name: "Tiya", demo: true };
export const loadProfile = (signal) => api("/auth/me", undefined, signal);

export async function authenticate(fields, signup) {
  const result = await api(signup ? "/auth/signup" : "/auth/login", fields);
  sessionStorage.setItem("token", result.token);
}

export async function logout() {
  await api("/auth/logout", {});
  sessionStorage.removeItem("token");
}
