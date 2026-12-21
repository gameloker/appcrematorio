import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512,
};
export const contentType = "image/png";

export default function Icon() {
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
            width: 420,
            height: 420,
            borderRadius: 210,
            background: "#FBF4E3",
            border: "20px solid #C9932B",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "18px 36px",
              borderRadius: 22,
              background: "#F8EBC7",
              border: "8px solid #C9932B",
              color: "#2B241E",
              fontSize: 58,
              fontWeight: 700,
              fontFamily: "Georgia, serif",
              letterSpacing: -1,
            }}
          >
            PetMemories
          </div>
          <div
            style={{
              marginTop: 22,
              color: "#A6761C",
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: 4,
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
