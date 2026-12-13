"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary when the root layout itself fails.
 *
 * It cannot rely on the app's stylesheet or pixel components, so the fallback
 * is deliberately self-contained and inline-styled.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          background: "#FDF6E0",
          color: "#2B2B2B",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        <main
          style={{
            maxWidth: "560px",
            border: "4px solid #2B2B2B",
            background: "#FFFFFF",
            boxShadow: "6px 6px 0 #2B2B2B",
            padding: "28px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#8A3B12",
            }}
          >
            PRAJVALA · Gangguan sistem
          </p>
          <h1 style={{ margin: "14px 0 0", fontSize: "22px", lineHeight: 1.35 }}>
            Aplikasi belum dapat dimuat.
          </h1>
          <p
            style={{
              margin: "10px 0 0",
              fontSize: "14px",
              lineHeight: 1.7,
              color: "#4A4A4A",
            }}
          >
            Terjadi kesalahan pada lapisan utama. Muat ulang halaman. Bila masalah
            berlanjut, hubungi halo@prajvala.id dan sertakan kode kejadian di bawah.
          </p>
          {error.digest ? (
            <p
              style={{
                margin: "10px 0 0",
                fontFamily: "ui-monospace, SFMono-Regular, monospace",
                fontSize: "12px",
                color: "#6B6B6B",
              }}
            >
              Kode kejadian: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "20px",
              minHeight: "44px",
              padding: "0 20px",
              border: "3px solid #2B2B2B",
              background: "#F2C94C",
              color: "#2B2B2B",
              fontSize: "14px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "4px 4px 0 #2B2B2B",
            }}
          >
            Muat ulang
          </button>
        </main>
      </body>
    </html>
  );
}
