import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./mock-start.js";
if (import.meta.env.DEV) window.__smartTripProfiler = [];
createRoot(document.getElementById("root")).render(<App />);
