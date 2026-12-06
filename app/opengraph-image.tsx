import { ImageResponse } from "next/og";

export const alt =
  "WorkContext — carry the work between coding sessions.";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 64,
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#0a0c0a",
        color: "#f2f5ee",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 560,
          height: 560,
          right: -110,
          top: -190,
          borderRadius: 280,
          backgroundColor: "#152016",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 370,
          height: 370,
          right: 56,
          top: 125,
          borderRadius: 185,
          border: "1px solid #263326",
        }}
      />
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 590,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 44,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 9,
                  backgroundColor: "#d4f34a",
                  color: "#0a0c0a",
                  fontSize: 28,
                  fontWeight: 900,
                }}
              >
                W
              </div>
              WorkContext
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 66,
                color: "#d4f34a",
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: 3,
              }}
            >
              HUMAN-REVIEWED HANDOFFS
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                marginTop: 18,
                fontSize: 58,
                fontWeight: 700,
                letterSpacing: -2,
                lineHeight: 1.08,
              }}
            >
              <span>Carry the work.</span>
              <span>Not just the code.</span>
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 20,
                color: "#a6aea1",
                fontSize: 20,
                lineHeight: 1.5,
              }}
            >
              Portable context for your next AI-assisted coding session.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 350,
              padding: 26,
              border: "1px solid #30392d",
              borderRadius: 14,
              backgroundColor: "#111511",
              boxShadow: "0 24px 70px rgba(0,0,0,0.42)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                color: "#d4f34a",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: "#d4f34a",
                }}
              />
              CHECKPOINT READY
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 26,
                color: "#f2f5ee",
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              Auth session refactor
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 22,
                color: "#83907e",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              NEXT ACTION
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 8,
                color: "#d6ddd1",
                fontSize: 17,
                lineHeight: 1.45,
              }}
            >
              Verify the refresh flow, then run the auth tests.
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 24,
                paddingTop: 16,
                borderTop: "1px solid #283027",
                color: "#929c8c",
                fontSize: 13,
              }}
            >
              Decisions, progress, and what remains
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 18,
            borderTop: "1px solid #263026",
            color: "#8d9788",
            fontSize: 13,
            letterSpacing: 1,
          }}
        >
          <span>WORKCONTEXT.ME</span>
          <span>CONTEXT THAT MOVES WITH THE WORK</span>
        </div>
      </div>
    </div>,
    size,
  );
}
