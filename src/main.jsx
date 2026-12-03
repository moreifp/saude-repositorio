import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { AvisoVersaoNova } from "./AvisoVersaoNova";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <>
    <App />
    <AvisoVersaoNova />
  </>,
);
