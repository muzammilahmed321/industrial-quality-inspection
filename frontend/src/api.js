export const API = "http://127.0.0.1:8000";
export async function api(path, options = {}) {
  const headers = { ...options.headers };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(API + path, { ...options, headers });
  if (res.status === 401 && !path.includes("/auth/login")) {
    localStorage.removeItem("token");
    window.location = "/login";
  }
  return res;
}