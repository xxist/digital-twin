import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "AI Digital Twin";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// UPDATE: Replace with your name and title
export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#0E0D0A",
          fontFamily: "Inter, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              width: "80px",
              height: "80px",
              borderRadius: "50%",
              backgroundColor: "#F6FF2A",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "32px",
              fontWeight: 700,
              color: "#0E0D0A",
            }}
          >
            DT
          </div>
        </div>
        <div
          style={{
            fontSize: "64px",
            fontWeight: 600,
            color: "#FFFFF7",
            letterSpacing: "-3px",
            lineHeight: 1,
            textAlign: "center",
          }}
        >
          YOUR NAME
        </div>
        <div
          style={{
            fontSize: "20px",
            fontWeight: 500,
            color: "rgba(255,255,247,0.6)",
            letterSpacing: "4px",
            textTransform: "uppercase" as const,
            marginTop: "16px",
          }}
        >
          Your Title
        </div>
        <div
          style={{
            fontSize: "24px",
            fontWeight: 400,
            color: "#F6FF2A",
            marginTop: "40px",
            letterSpacing: "-0.5px",
          }}
        >
          Ask Me Anything — AI Digital Twin
        </div>
      </div>
    ),
    { ...size }
  );
}
