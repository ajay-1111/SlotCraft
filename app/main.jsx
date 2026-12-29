import { createRoot } from "react-dom/client";
import "./globals.css";
import Launch from "./launch";
import Home from "./page";
createRoot(document.getElementById("root")).render(
  <>
    <Launch />
    <Home />
  </>,
);
