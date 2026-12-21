import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./site.css";

// StrictMode is left out on purpose: it mounts effects twice in development, which would
// start two capture passes and two animation loops for the same canvas.
createRoot(document.getElementById("root")!).render(<App />);
