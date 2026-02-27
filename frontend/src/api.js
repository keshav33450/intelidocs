import axios from "axios";
import { auth } from "./firebase";

export const api = axios.create({
  baseURL: "http://localhost:8000",
  timeout: 30000
});

api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } catch (error) {
        console.warn("Failed to get Firebase ID token, sending request without auth.", error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED" || error.message === "Network Error") {
      console.warn("API network error, falling back to mock data if available.", error);
    }
    return Promise.reject(error);
  }
);

export default api;
