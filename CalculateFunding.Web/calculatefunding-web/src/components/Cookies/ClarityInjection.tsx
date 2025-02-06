import React, { useEffect } from "react";
import Clarity from "@microsoft/clarity";

interface ClarityProps {
  cookieConsent: boolean | null;
}

const ClarityInjection: React.FC<ClarityProps> = ({ cookieConsent }) => {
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

      // Initialize Clarity tracking
      Clarity.init(clarityKey);
      if (window.clarity){
          window.clarity("consent");
          console.log("Clarity tracking started with key:", clarityKey);
        }
      } else if (cookieConsent === false && window.clarity) {
          window.clarity("consent", false);
          window.clarity("stop");
        console.log("Clarity consent set to false - Clarity Tracking stopped.");
      }
  }, [cookieConsent]);

  return null;
};

export default ClarityInjection;
