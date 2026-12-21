import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#FAF8F4",
        }}
      >
        <div
          style={{
            width: 148,
            height: 148,
            borderRadius: 74,
            background: "#FBF4E3",
            border: "7px solid #C9932B",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px 14px",
              borderRadius: 8,
              background: "#F8EBC7",
              border: "3px solid #C9932B",
              color: "#2B241E",
              fontSize: 21,
              fontWeight: 700,
              fontFamily: "Georgia, serif",
              letterSpacing: -0.5,
            }}
          >
            PetMemories
          </div>
          <div
            style={{
              marginTop: 8,
              color: "#A6761C",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            Actas
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
