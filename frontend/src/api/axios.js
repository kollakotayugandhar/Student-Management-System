import axios from "axios";

const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_URL ||
        (isLocalHost
            ? "http://localhost:5000/api"
            : "https://student-management-system-1-l7p0.onrender.com/api")
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    console.log("TOKEN SENT:", token);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export default api;
