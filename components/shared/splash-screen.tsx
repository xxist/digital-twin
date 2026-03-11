"use client";

import { useEffect, useState } from "react";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => setVisible(false), 500);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`splash-screen ${fadeOut ? "splash-fade-out" : ""}`}
      aria-live="polite"
      aria-label="Loading"
      role="status"
    >
      <div className="splash-mark">
        <span className="splash-initials">DT</span>
      </div>

      <style jsx>{`
        .splash-screen {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #0E0D0A;
          transition: opacity 0.5s ease-out;
          opacity: 1;
        }

        .splash-fade-out {
          opacity: 0;
          pointer-events: none;
        }

        .splash-mark {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: #F6FF2A;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: splash-pulse 1.4s ease-in-out infinite;
        }

        .splash-initials {
          font-size: 28px;
          font-weight: 700;
          color: #0E0D0A;
          letter-spacing: 0.02em;
          user-select: none;
        }

        @keyframes splash-pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(246, 255, 42, 0.4);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 0 24px 8px rgba(246, 255, 42, 0.15);
          }
        }
      `}</style>
    </div>
  );
}
