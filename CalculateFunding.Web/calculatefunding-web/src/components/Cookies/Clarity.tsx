import React, { useEffect } from "react";

interface ClarityProps {
  cookieConsent: boolean | null;
}

interface ClarityWindow extends Window {
  clarity?: {
    (...args: any[]): void;
    q?: any[];
  };
}

const STATIC_NONCE = "abc123"; // Predefined CSP nonce for testing 

const Clarity: React.FC<ClarityProps> = ({ cookieConsent }) => {
  useEffect(() => {
    if (cookieConsent === true) {
      const windowLocation = window.location.href;
      let clarityKey = "";

      if (windowLocation.includes("dv.")) {
        clarityKey = "p42ztr5yg3";
      } else if (windowLocation.includes("te.")) {
        clarityKey = "pz0np9dduz";
      } else if (windowLocation.includes("sb.")) {
        clarityKey = "otv4qx6ae2"; 
      } else if (windowLocation.includes("localhost:3000")) {
        clarityKey = "p42ztr5yg3";
      } else {
        console.warn("Clarity key not set: no matching hostname pattern.");
        return;
      }

      // Injecting Clarity script with predifined nonce
      (function (
        c: ClarityWindow,
        l: Document,
        a: any,
        r: string,
        i: string,
      ) {
        c[a] =
          c[a] ||
          function (...args: any[]) {
            const clarity = c[a] as { q?: any[] };
            if (!clarity.q) {
              clarity.q = [];
            }
            clarity.q.push(args);
          };

        const t: HTMLScriptElement = l.createElement(r) as HTMLScriptElement;
        t.async = true;
        t.src = `https://www.clarity.ms/tag/${i}`;
        t.setAttribute("nonce", STATIC_NONCE); // Apply the predefined nonce

        const scripts = l.getElementsByTagName(r);
        const y = scripts.length > 0 ? (scripts[0] as HTMLScriptElement) : null;

        if (y && y.parentNode) {
          y.parentNode.insertBefore(t, y);
        } else {
          console.error("Failed to inject Clarity script: target node not found.");
        }
      })(window as ClarityWindow, document, "clarity", "script", clarityKey);

      console.log("Clarity script loaded with predefined nonce:", STATIC_NONCE);
    } else if (cookieConsent === false) {
      if (window.clarity) {
        window.clarity("consent", false); 
        window.clarity("stop"); 
        console.log("Clarity consent set to false - Clarity Tracking stopped.");
      } else {
        console.warn("Clarity object not available. Did you reject cookies before the script was loaded?");
      }
    }
  }, [cookieConsent]);

  return null;
};

export default Clarity;
