import axios from "axios";

const TOKEN_KEY = "incidentdesk_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 15000 });

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Every failure becomes { status, message, fields }, so pages handle one shape.
http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const details = error.response?.data?.error;
    if (status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event("session-expired"));
    }
    return Promise.reject({
      status,
      message: details?.message ?? "Could not reach the server. Check your connection and try again.",
      fields: details?.fields ?? {},
    });
  }
);

export const api = {
  register: (body) => http.post("/auth/register", body),
  login: (body) => http.post("/auth/login", body),
  me: () => http.get("/auth/me"),
  users: () => http.get("/users"),
  services: () => http.get("/services"),
  createService: (body) => http.post("/services", body),
  updateService: (id, body) => http.patch(`/services/${id}`, body),
  incidents: (params) => http.get("/incidents", { params }),
  incident: (id) => http.get(`/incidents/${id}`),
  createIncident: (body) => http.post("/incidents", body),
  changeStatus: (id, body) => http.patch(`/incidents/${id}/status`, body),
  assign: (id, assignee) => http.patch(`/incidents/${id}/assignee`, { assignee }),
  comment: (id, message) => http.post(`/incidents/${id}/comments`, { message }),
  dashboard: () => http.get("/dashboard"),
};
