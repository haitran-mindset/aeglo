import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../ui/App";
import "../../ui/styles.css";
document.body.classList.add("sidepanel-body");
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App compact={true} />
  </React.StrictMode>,
);
