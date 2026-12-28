const API_URL = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "/api";

export default API_URL;