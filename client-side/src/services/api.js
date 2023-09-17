import axios from "axios";

// One client for every call to the API. The base URL comes from
// VITE_API_URL so a deployed build can point at its own server.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3001/api",
});

export const savedToken = () => {
  try {
    return JSON.parse(window.localStorage.getItem("loggedUser"))?.token;
  } catch {
    return undefined;
  }
};

// Send the saved token unless the call already set its own header.
api.interceptors.request.use((config) => {
  const token = savedToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
