import { continueRender, delayRender } from "remotion";
import { useEffect, useState } from "react";

const POPPINS_HREF =
  "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap";

export const FontLoader: React.FC = () => {
  const [handle] = useState(() => delayRender("Loading Poppins"));

  useEffect(() => {
    const existing = document.head.querySelector(
      `link[data-skyt-poppins="true"]`,
    );
    if (existing) {
      continueRender(handle);
      return;
    }
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = POPPINS_HREF;
    link.setAttribute("data-skyt-poppins", "true");
    link.onload = () => {
      if (typeof document.fonts?.ready?.then === "function") {
        document.fonts.ready.then(() => continueRender(handle));
      } else {
        continueRender(handle);
      }
    };
    link.onerror = () => continueRender(handle);
    document.head.appendChild(link);
  }, [handle]);

  return null;
};
