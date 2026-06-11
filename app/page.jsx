"use client";

import { useState, useEffect, useRef } from "react";
import { ethers } from "ethers";
import { factoryAddress, factoryABI } from "../src/utils/constants";
import { supabase } from "../src/utils/supabase";

// ─── GLOBAL STYLES ────────────────────────────────────────────
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&family=Playfair+Display:wght@600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --ink:        #0A0F1E;
    --ink-2:      #111827;
    --surface:    #0D1526;
    --muted:      #1E2A3E;
    --border:     rgba(255,255,255,0.07);
    --border-hi:  rgba(255,255,255,0.13);
    --text-1:     #F0F4FF;
    --text-2:     #8B9DC0;
    --text-3:     #4B5E80;
    --green:      #00E5A0;
    --green-dim:  rgba(0,229,160,0.12);
    --green-glow: rgba(0,229,160,0.25);
    --blue:       #4F8EF7;
    --blue-dim:   rgba(79,142,247,0.12);
    --purple:     #9B6BF7;
    --font-display: 'Playfair Display', Georgia, serif;
    --font-body:    'DM Sans', system-ui, sans-serif;
    --r-sm: 8px;
    --r-md: 14px;
    --r-lg: 20px;
    --r-xl: 28px;
  }

  html { scroll-behavior: smooth; }

  body {
    background: var(--ink);
    color: var(--text-1);
    font-family: var(--font-body);
    -webkit-font-smoothing: antialiased;
  }

  /* ── Scrollbar */
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(0,229,160,0.25); border-radius: 2px; }

  /* ── Keyframes */
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes orbFloat {
    0%, 100% { transform: translateY(0px) scale(1); }
    50%       { transform: translateY(-24px) scale(1.04); }
  }
  @keyframes rotateSlow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes ticker {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }
  @keyframes blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0; }
  }
  @keyframes pulseRing {
    0%   { box-shadow: 0 0 0 0   rgba(0,229,160,0.4); }
    70%  { box-shadow: 0 0 0 12px rgba(0,229,160,0);   }
    100% { box-shadow: 0 0 0 0   rgba(0,229,160,0);   }
  }
  @keyframes lineGrow {
    from { scaleY: 0; }
    to   { scaleY: 1; }
  }
  @keyframes dash {
    to { stroke-dashoffset: 0; }
  }
  @keyframes cubeFloat {
    0%, 100% { transform: rotateX(20deg) rotateY(0deg) translateY(0); }
    50%       { transform: rotateX(20deg) rotateY(180deg) translateY(-16px); }
  }
  @keyframes shimText {
    0%   { background-position: -400px center; }
    100% { background-position: 400px center; }
  }
  @keyframes marqueeTick {
    0%   { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }

  .reveal {
    opacity: 0;
    transform: translateY(24px);
    transition: opacity 0.7s cubic-bezier(.16,1,.3,1), transform 0.7s cubic-bezier(.16,1,.3,1);
  }
  .reveal.visible {
    opacity: 1;
    transform: translateY(0);
  }

  .card-hover {
    transition: border-color 0.25s, box-shadow 0.25s, transform 0.25s;
  }
  .card-hover:hover {
    border-color: rgba(0,229,160,0.3) !important;
    box-shadow: 0 0 40px rgba(0,229,160,0.08);
    transform: translateY(-2px);
  }

  input, textarea {
    font-family: var(--font-body);
    background: rgba(13,21,38,0.9);
    border: 1px solid var(--border-hi);
    color: var(--text-1);
    border-radius: var(--r-sm);
    padding: 12px 16px;
    font-size: 14px;
    width: 100%;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  input:focus {
    border-color: var(--green);
    box-shadow: 0 0 0 3px rgba(0,229,160,0.12);
  }
  input::placeholder { color: var(--text-3); }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
  }
`;

// ─── REVEAL ON SCROLL ─────────────────────────────────────────
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach(
          (e) => e.isIntersecting && e.target.classList.add("visible"),
        ),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

// ─── PARTICLE FIELD ───────────────────────────────────────────
function ParticleField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const pts = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0002,
      vy: (Math.random() - 0.5) * 0.0002,
      r: Math.random() * 1.2 + 0.3,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pts.forEach((p) => {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
        const px = p.x * canvas.width,
          py = p.y * canvas.height;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,229,160,0.45)";
        ctx.fill();
      });
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const ax = pts[i].x * canvas.width,
            ay = pts[i].y * canvas.height;
          const bx = pts[j].x * canvas.width,
            by = pts[j].y * canvas.height;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < 110) {
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = `rgba(0,229,160,${0.07 * (1 - d / 110)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  return (
    <canvas
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}

// ─── ABSTRACT CUBE SVG ────────────────────────────────────────
function IsoCube({ size = 120, color = "#00E5A0", style }) {
  const h = size * 0.866;
  return (
    <svg
      width={size}
      height={size * 1.15}
      viewBox={`0 0 ${size} ${size * 1.15}`}
      fill="none"
      style={style}
    >
      {/* top */}
      <polygon
        points={`${size / 2},0 ${size},${h * 0.5} ${size / 2},${h} 0,${h * 0.5}`}
        fill={`${color}18`}
        stroke={`${color}50`}
        strokeWidth="0.8"
      />
      {/* left */}
      <polygon
        points={`0,${h * 0.5} ${size / 2},${h} ${size / 2},${size * 1.15} 0,${h * 0.85}`}
        fill={`${color}0D`}
        stroke={`${color}30`}
        strokeWidth="0.8"
      />
      {/* right */}
      <polygon
        points={`${size},${h * 0.5} ${size / 2},${h} ${size / 2},${size * 1.15} ${size},${h * 0.85}`}
        fill={`${color}08`}
        stroke={`${color}20`}
        strokeWidth="0.8"
      />
    </svg>
  );
}

// ─── MARQUEE TICKER ───────────────────────────────────────────
function MarqueeTicker() {
  const items = [
    "Smart Contract Escrow",
    "Zero Platform Fee",
    "Milestone-Based Payment",
    "On-Chain Arbitration",
    "Trustless Transactions",
    "Decentralized Verification",
    "Instant Settlement",
    "Open Source Protocol",
  ];
  const row = [...items, ...items];
  return (
    <div
      style={{
        overflow: "hidden",
        borderTop: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
        padding: "14px 0",
        background: "rgba(0,229,160,0.02)",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 48,
          width: "max-content",
          animation: "marqueeTick 30s linear infinite",
        }}
      >
        {row.map((t, i) => (
          <span
            key={i}
            style={{
              whiteSpace: "nowrap",
              fontSize: 12,
              fontWeight: 500,
              letterSpacing: "0.08em",
              color: "var(--text-3)",
              textTransform: "uppercase",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span style={{ color: "var(--green)", fontSize: 8 }}>◆</span> {t}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────
function Navbar({ onConnect }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const fn = () => setSolid(window.scrollY > 60);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        padding: "0 40px",
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: solid ? "rgba(10,15,30,0.88)" : "transparent",
        backdropFilter: solid ? "blur(20px)" : "none",
        borderBottom: solid
          ? "1px solid var(--border)"
          : "1px solid transparent",
        transition: "background 0.3s, border-color 0.3s, backdrop-filter 0.3s",
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            background: "linear-gradient(135deg, var(--green), var(--blue))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 1L15 4.5V8C15 11.5 11.5 14.5 8 15C4.5 14.5 1 11.5 1 8V4.5L8 1Z"
              stroke="white"
              strokeWidth="1.2"
              fill="none"
            />
            <path
              d="M5 8L7 10L11 6"
              stroke="white"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 600,
            fontSize: 16,
            color: "var(--text-1)",
            letterSpacing: "-0.01em",
          }}
        >
          Escrow3
        </span>
      </div>

      {/* Links */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 32,
          fontSize: 13,
          color: "var(--text-2)",
        }}
        className="hide-mobile"
      >
        {["Platform", "Cara Kerja", "Keamanan", "Docs"].map((l) => (
          <a
            key={l}
            href="#"
            style={{
              color: "var(--text-2)",
              textDecoration: "none",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.target.style.color = "var(--text-1)")}
            onMouseLeave={(e) => (e.target.style.color = "var(--text-2)")}
          >
            {l}
          </a>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onConnect}
        style={{
          height: 38,
          padding: "0 20px",
          borderRadius: var_r_sm,
          border: "1px solid var(--border-hi)",
          background: "rgba(255,255,255,0.04)",
          color: "var(--text-1)",
          fontSize: 13,
          fontWeight: 500,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 8,
          transition: "background 0.2s, border-color 0.2s",
          fontFamily: "var(--font-body)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(0,229,160,0.08)";
          e.currentTarget.style.borderColor = "rgba(0,229,160,0.4)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "rgba(255,255,255,0.04)";
          e.currentTarget.style.borderColor = "var(--border-hi)";
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h7" />
          <circle cx="18" cy="18" r="3" />
          <path d="M18 15v3l2 1" />
        </svg>
        Connect Wallet
      </button>
    </nav>
  );
}

// tiny helper to avoid template literal issues with CSS vars
const var_r_sm = "var(--r-sm)";

// ─── DATA STATIS GLOBAL (DIPINDAHKAN KE LUAR AGAR BEBAS EROR ESLINT) ───
const words = ["Freelancer.", "Developer.", "Designer.", "Klien."];

// ─── HERO COMPONENT ───────────────────────────────────────────────────
function Hero({ onConnect }) {
  const [typed, setTyped] = useState("");
  const wordRef = useRef({ w: 0, c: 0, del: false, pause: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
      const s = wordRef.current;
      if (s.pause > 0) {
        s.pause--;
        return;
      }
      const word = words[s.w];
      if (!s.del) {
        if (s.c < word.length) {
          s.c++;
          setTyped(word.slice(0, s.c));
        } else {
          s.del = true;
          s.pause = 28;
        }
      } else {
        if (s.c > 0) {
          s.c--;
          setTyped(word.slice(0, s.c));
        } else {
          s.del = false;
          s.w = (s.w + 1) % words.length;
          s.pause = 8;
        }
      }
    }, 60);
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      style={{
        position: "relative",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "120px 24px 80px",
        overflow: "hidden",
        textAlign: "center",
      }}
    >
      <ParticleField />

      {/* Orbs */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "8%",
            left: "12%",
            width: 480,
            height: 480,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(0,229,160,0.07) 0%, transparent 65%)",
            animation: "orbFloat 9s ease-in-out infinite",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "5%",
            right: "8%",
            width: 560,
            height: 560,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(79,142,247,0.06) 0%, transparent 65%)",
            animation: "orbFloat 11s ease-in-out infinite 3s",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "40%",
            right: "20%",
            width: 300,
            height: 300,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(155,107,247,0.05) 0%, transparent 65%)",
            animation: "orbFloat 7s ease-in-out infinite 1.5s",
          }}
        />
      </div>

      {/* Floating isometric cubes */}
      <IsoCube
        size={96}
        color="#00E5A0"
        style={{
          position: "absolute",
          top: "14%",
          left: "6%",
          animation: "cubeFloat 8s ease-in-out infinite",
          opacity: 0.6,
        }}
      />
      <IsoCube
        size={64}
        color="#4F8EF7"
        style={{
          position: "absolute",
          top: "22%",
          right: "7%",
          animation: "cubeFloat 10s ease-in-out infinite 2s",
          opacity: 0.5,
        }}
      />
      <IsoCube
        size={48}
        color="#9B6BF7"
        style={{
          position: "absolute",
          bottom: "28%",
          left: "4%",
          animation: "cubeFloat 12s ease-in-out infinite 1s",
          opacity: 0.4,
        }}
      />
      <IsoCube
        size={40}
        color="#00E5A0"
        style={{
          position: "absolute",
          bottom: "18%",
          right: "5%",
          animation: "cubeFloat 9s ease-in-out infinite 3.5s",
          opacity: 0.35,
        }}
      />

      {/* Content */}
      <div style={{ position: "relative", zIndex: 2, maxWidth: 760 }}>
        {/* Eyebrow */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 14px 6px 8px",
            borderRadius: 999,
            border: "1px solid rgba(0,229,160,0.25)",
            background: "rgba(0,229,160,0.06)",
            marginBottom: 32,
            animation: "fadeUp 0.6s ease forwards",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "var(--green)",
              display: "inline-block",
              animation: "pulseRing 2.5s ease infinite",
            }}
          />
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: "var(--green)",
              letterSpacing: "0.04em",
            }}
          >
            Sekarang Live di Testnet — Deploy Kontrak dalam 30 Detik
          </span>
        </div>

        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(34px, 5vw, 60px)",
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: "-0.01em",
            color: "var(--text-1)",
            animation: "fadeUp 0.65s ease 0.08s both",
            marginBottom: 8,
          }}
        >
          Bayar Tepat Waktu,
          <br />
          <span style={{ color: "var(--green)", fontStyle: "italic" }}>
            Setiap Saat.
          </span>
        </h1>

        {/* Typewriter */}
        <div
          style={{
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 28,
            animation: "fadeUp 0.65s ease 0.16s both",
            overflow: "hidden",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "clamp(16px, 2.2vw, 22px)",
              fontWeight: 400,
              letterSpacing: "0.01em",
              color: "var(--text-2)",
              whiteSpace: "nowrap",
            }}
          >
            Untuk setiap{" "}
            <span
              style={{
                color: "var(--text-1)",
                fontWeight: 500,
                borderBottom: "1.5px solid var(--green)",
                paddingBottom: 1,
              }}
            >
              {typed}
              <span
                style={{
                  animation: "blink 1s step-end infinite",
                  color: "var(--green)",
                  fontWeight: 300,
                }}
              >
                |
              </span>
            </span>
          </span>
        </div>

        <p
          style={{
            fontSize: 16,
            lineHeight: 1.7,
            color: "var(--text-2)",
            maxWidth: 560,
            margin: "0 auto 48px",
            animation: "fadeUp 0.65s ease 0.24s both",
          }}
        >
          Smart contract escrow yang berjalan otomatis di atas Ethereum. Dana
          terkunci, milestone diverifikasi on-chain, pembayaran cair tanpa
          campur tangan siapapun.
        </p>

        {/* CTAs */}
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "center",
            flexWrap: "wrap",
            animation: "fadeUp 0.65s ease 0.32s both",
          }}
        >
          <button
            onClick={onConnect}
            style={{
              height: 52,
              padding: "0 32px",
              borderRadius: "var(--r-md)",
              background: "var(--green)",
              color: "#0A0F1E",
              fontWeight: 600,
              fontSize: 15,
              border: "none",
              cursor: "pointer",
              fontFamily: "var(--font-body)",
              transition: "opacity 0.2s, transform 0.2s",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = "0.88";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = "1";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            Mulai Sekarang
          </button>
          <a
            href="#platform"
            style={{
              height: 52,
              padding: "0 28px",
              borderRadius: "var(--r-md)",
              border: "1px solid var(--border-hi)",
              background: "transparent",
              color: "var(--text-1)",
              fontSize: 15,
              fontWeight: 500,
              cursor: "pointer",
              fontFamily: "var(--font-body)",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: 8,
              transition: "border-color 0.2s, background 0.2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)";
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--border-hi)";
              e.currentTarget.style.background = "transparent";
            }}
          >
            Lihat Platform ↓
          </a>
        </div>

        {/* Social proof */}
        <div
          style={{
            marginTop: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 24,
            animation: "fadeUp 0.65s ease 0.4s both",
          }}
        >
          <div style={{ display: "flex" }}>
            {["#A", "#B", "#C", "#D"].map((_, i) => (
              <div
                key={i}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "2px solid var(--ink)",
                  marginLeft: i ? -8 : 0,
                  background: ["#1E3A5F", "#0F4C3A", "#3B1F6A", "#1A3060"][i],
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 10,
                  color: "rgba(255,255,255,0.6)",
                  fontWeight: 600,
                }}
              >
                {["KA", "RS", "BW", "DP"][i]}
              </div>
            ))}
          </div>
          <span style={{ fontSize: 13, color: "var(--text-2)" }}>
            Dipercaya <strong style={{ color: "var(--text-1)" }}>3,200+</strong>{" "}
            freelancer di Indonesia
          </span>
        </div>
      </div>

      {/* Scroll hint */}
      <div
        style={{
          position: "absolute",
          bottom: 36,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          opacity: 0.35,
        }}
      >
        <div
          style={{
            width: 22,
            height: 36,
            borderRadius: 11,
            border: "1.5px solid var(--text-3)",
            display: "flex",
            justifyContent: "center",
            paddingTop: 6,
          }}
        >
          <div
            style={{
              width: 3,
              height: 8,
              borderRadius: 2,
              background: "var(--text-3)",
              animation: "fadeIn 1.5s ease infinite alternate",
            }}
          />
        </div>
      </div>
    </section>
  );
}

// ─── PLATFORM MOCKUP ──────────────────────────────────────────
function PlatformMockup() {
  const [activeTab, setActiveTab] = useState(0);
  const tabs = ["Escrow Aktif", "Riwayat", "Sengketa"];
  const contracts = [
    {
      id: "0x4F2a...b8C1",
      client: "PT Kreasi Digital",
      amount: "1.8 ETH",
      progress: 66,
      ms: [true, true, false],
      label: "Milestone 3/3",
    },
    {
      id: "0x8B1c...3aD9",
      client: "Startup Nusantara",
      amount: "0.75 ETH",
      progress: 33,
      ms: [true, false, false],
      label: "Milestone 1/3",
    },
    {
      id: "0x2E9f...7bA0",
      client: "Komunitas Dev ID",
      amount: "3.2 ETH",
      progress: 100,
      ms: [true, true, true],
      label: "Selesai",
    },
  ];

  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border-hi)",
        borderRadius: "var(--r-xl)",
        overflow: "hidden",
        boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
      }}
    >
      {/* Window chrome */}
      <div
        style={{
          padding: "14px 20px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: 12,
          background: "rgba(255,255,255,0.02)",
        }}
      >
        <div style={{ display: "flex", gap: 6 }}>
          {["#FF5F57", "#FFBD2E", "#28C840"].map((c, i) => (
            <div
              key={i}
              style={{
                width: 11,
                height: 11,
                borderRadius: "50%",
                background: c,
                opacity: 0.7,
              }}
            />
          ))}
        </div>
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              background: "rgba(255,255,255,0.05)",
              borderRadius: 6,
              padding: "4px 16px",
              fontSize: 11,
              color: "var(--text-3)",
              fontFamily: "var(--font-body)",
            }}
          >
            app.escrow3.eth
          </div>
        </div>
      </div>

      {/* App layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "200px 1fr",
          minHeight: 380,
        }}
      >
        {/* Sidebar */}
        <div
          style={{
            borderRight: "1px solid var(--border)",
            padding: "20px 12px",
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "var(--text-3)",
              textTransform: "uppercase",
              paddingLeft: 12,
              marginBottom: 8,
            }}
          >
            Menu
          </div>
          {["Dashboard", "Kontrak Saya", "Deploy Baru", "Pengaturan"].map(
            (item, i) => (
              <div
                key={i}
                style={{
                  padding: "8px 12px",
                  borderRadius: "var(--r-sm)",
                  marginBottom: 2,
                  background: i === 1 ? "rgba(0,229,160,0.08)" : "transparent",
                  color: i === 1 ? "var(--green)" : "var(--text-2)",
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: "50%",
                    background: i === 1 ? "var(--green)" : "transparent",
                    flexShrink: 0,
                  }}
                />
                {item}
              </div>
            ),
          )}
          <div
            style={{
              margin: "16px 12px 8px",
              borderTop: "1px solid var(--border)",
            }}
          />
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "var(--r-sm)",
              background: "rgba(0,229,160,0.04)",
              border: "1px solid rgba(0,229,160,0.12)",
            }}
          >
            <div
              style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 4 }}
            >
              Total Dana Terkunci
            </div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: "var(--green)",
                fontFamily: "var(--font-display)",
              }}
            >
              5.75 ETH
            </div>
            <div style={{ fontSize: 10, color: "var(--text-3)", marginTop: 2 }}>
              ≈ $18,240 USD
            </div>
          </div>
        </div>

        {/* Main */}
        <div style={{ padding: 20 }}>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
            {tabs.map((t, i) => (
              <button
                key={i}
                onClick={() => setActiveTab(i)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: "pointer",
                  fontFamily: "var(--font-body)",
                  background:
                    activeTab === i ? "rgba(0,229,160,0.1)" : "transparent",
                  color: activeTab === i ? "var(--green)" : "var(--text-2)",
                  transition: "all 0.2s",
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Contract list */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {contracts.map((c, i) => (
              <div
                key={i}
                style={{
                  padding: "14px 16px",
                  borderRadius: "var(--r-md)",
                  border: "1px solid var(--border)",
                  background: "rgba(255,255,255,0.02)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontFamily: "monospace",
                        color: "var(--green)",
                        marginBottom: 2,
                      }}
                    >
                      {c.id}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-2)" }}>
                      {c.client}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "var(--text-1)",
                      }}
                    >
                      {c.amount}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color:
                          c.progress === 100 ? "var(--green)" : "var(--text-3)",
                        marginTop: 2,
                      }}
                    >
                      {c.label}
                    </div>
                  </div>
                </div>
                {/* Progress */}
                <div
                  style={{
                    height: 3,
                    borderRadius: 2,
                    background: "rgba(255,255,255,0.06)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${c.progress}%`,
                      background:
                        "linear-gradient(90deg, var(--green), var(--blue))",
                      borderRadius: 2,
                      transition: "width 1s ease",
                    }}
                  />
                </div>
                {/* Milestone dots */}
                <div style={{ display: "flex", gap: 6 }}>
                  {c.ms.map((done, j) => (
                    <div
                      key={j}
                      style={{
                        height: 20,
                        flex: 1,
                        borderRadius: 4,
                        background: done
                          ? "rgba(0,229,160,0.15)"
                          : "rgba(255,255,255,0.04)",
                        border: `1px solid ${done ? "rgba(0,229,160,0.35)" : "var(--border)"}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 9,
                        color: done ? "var(--green)" : "var(--text-3)",
                        fontWeight: 600,
                      }}
                    >
                      {done ? "✓" : `M${j + 1}`}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── FEATURE GRID ─────────────────────────────────────────────
function FeatureGrid() {
  const features = [
    {
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
      ),
      color: "var(--green)",
      title: "Escrow Otomatis",
      body: "Dana dikunci oleh smart contract saat kontrak dibuat. Tidak ada manusia — termasuk kami — yang bisa menyentuhnya sebelum kondisi terpenuhi.",
      tag: "Core Feature",
    },
    {
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
      color: "var(--blue)",
      title: "Pembayaran Milestone",
      body: "Bagi proyek jadi beberapa tahap. Setiap milestone yang selesai dan disetujui klien akan otomatis mencairkan bagian pembayarannya.",
      tag: "Payments",
    },
    {
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
      color: "var(--purple)",
      title: "Arbitrase On-Chain",
      body: "Sengketa diselesaikan melalui mekanisme voting terdesentralisasi. Semua keputusan tercatat permanen di blockchain.",
      tag: "Dispute Resolution",
    },
    {
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
      color: "#F97316",
      title: "0% Platform Fee",
      body: "Kami tidak mengambil potongan dari setiap transaksi. Anda hanya membayar gas fee jaringan Ethereum yang sudah sangat kecil.",
      tag: "Pricing",
    },
    {
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
          <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
        </svg>
      ),
      color: "var(--green)",
      title: "Fully Open Source",
      body: "Seluruh smart contract dapat diaudit siapapun di Etherscan. Tidak ada logika tersembunyi, tidak ada backdoor.",
      tag: "Transparency",
    },
    {
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 00-3-3.87" />
          <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
      ),
      color: "var(--blue)",
      title: "Multi-Party Contract",
      body: "Dukung kontrak dengan lebih dari dua pihak — tim freelancer, sub-kontraktor, dan klien korporat dalam satu escrow.",
      tag: "Coming Soon",
    },
  ];

  return (
    <section
      id="platform"
      style={{ padding: "120px 40px", maxWidth: 1200, margin: "0 auto" }}
    >
      <div className="reveal" style={{ maxWidth: 560, marginBottom: 64 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: "var(--green)",
            textTransform: "uppercase",
            marginBottom: 16,
          }}
        >
          Platform
        </div>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(32px, 4vw, 52px)",
            fontWeight: 700,
            letterSpacing: "-0.015em",
            color: "var(--text-1)",
            lineHeight: 1.1,
            marginBottom: 20,
          }}
        >
          Infrastruktur Pembayaran
          <br />
          yang Tidak Bisa Dimanipulasi
        </h2>
        <p style={{ fontSize: 16, color: "var(--text-2)", lineHeight: 1.7 }}>
          Setiap fitur dirancang dari sudut pandang kepercayaan, bukan
          kenyamanan. Karena dalam freelance, satu transaksi yang gagal bisa
          menghancurkan hubungan kerja.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
          gap: 16,
        }}
      >
        {features.map((f, i) => (
          <div
            key={i}
            className="reveal card-hover"
            style={{
              padding: "28px 28px",
              borderRadius: "var(--r-lg)",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              position: "relative",
              overflow: "hidden",
              transitionDelay: `${i * 0.04}s`,
            }}
          >
            {/* Subtle top-left glow */}
            <div
              style={{
                position: "absolute",
                top: -40,
                left: -40,
                width: 120,
                height: 120,
                borderRadius: "50%",
                background: `${f.color}0A`,
                pointerEvents: "none",
              }}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${f.color}12`,
                  border: `1px solid ${f.color}28`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: f.color,
                }}
              >
                {f.icon}
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "var(--text-3)",
                  border: "1px solid var(--border)",
                  padding: "3px 8px",
                  borderRadius: 4,
                }}
              >
                {f.tag}
              </span>
            </div>

            <h3
              style={{
                fontSize: 17,
                fontWeight: 600,
                color: "var(--text-1)",
                marginBottom: 10,
                letterSpacing: "-0.01em",
              }}
            >
              {f.title}
            </h3>
            <p
              style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.65 }}
            >
              {f.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── VISUAL SECTION (mockup + copy) ───────────────────────────
function VisualSection() {
  return (
    <section
      style={{ padding: "80px 40px 120px", maxWidth: 1200, margin: "0 auto" }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 80,
          alignItems: "center",
        }}
      >
        {/* Copy */}
        <div className="reveal">
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 16,
            }}
          >
            Dashboard
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 3vw, 44px)",
              fontWeight: 700,
              letterSpacing: "-0.015em",
              color: "var(--text-1)",
              lineHeight: 1.1,
              marginBottom: 20,
            }}
          >
            Semua Kontrak Anda,
            <br />
            Satu Tempat.
          </h2>
          <p
            style={{
              fontSize: 15,
              color: "var(--text-2)",
              lineHeight: 1.7,
              marginBottom: 32,
            }}
          >
            Pantau status setiap kontrak, cairkan milestone, dan kelola sengketa
            dari dashboard yang dirancang untuk efisiensi kerja nyata, bukan
            sekadar display.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {[
              {
                n: "01",
                t: "Deploy kontrak",
                d: "Input alamat freelancer dan jumlah milestone. Smart contract dibuat dalam satu transaksi.",
              },
              {
                n: "02",
                t: "Kunci dana",
                d: "Transfer ETH ke dalam escrow. Dana terkunci otomatis, tidak bisa dicabut sepihak.",
              },
              {
                n: "03",
                t: "Cairkan per milestone",
                d: "Setiap milestone selesai, klien konfirmasi dan dana langsung masuk ke wallet freelancer.",
              },
            ].map((s, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 16, alignItems: "flex-start" }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "rgba(0,229,160,0.08)",
                    border: "1px solid rgba(0,229,160,0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    fontWeight: 700,
                    color: "var(--green)",
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  {s.n}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: "var(--text-1)",
                      marginBottom: 4,
                    }}
                  >
                    {s.t}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "var(--text-2)",
                      lineHeight: 1.5,
                    }}
                  >
                    {s.d}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mockup */}
        <div className="reveal" style={{ transitionDelay: "0.15s" }}>
          <PlatformMockup />
        </div>
      </div>
    </section>
  );
}

// 1. DEKLARASIKAN COUNTER DI LUAR (Terpisah)
function Counter({ to, suffix = "", dur = 1400, visible }) {
  // <-- Tambahkan prop visible di sini
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const t0 = Date.now();
    const step = () => {
      const p = Math.min((Date.now() - t0) / dur, 1);
      setV(Math.floor((1 - Math.pow(1 - p, 3)) * to));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [visible, to, dur]); // Dependensi sekarang valid 100%

  return (
    <>
      {v.toLocaleString()}
      {suffix}
    </>
  );
}

// 2. FUNGSI UTAMA STATS ROW NYA JADI SEPERTI INI
function StatsRow() {
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  const stats = [
    { label: "Kontrak Diselesaikan", value: 12400, suffix: "+" },
    { label: "Freelancer Aktif", value: 3200, suffix: "+" },
    { label: "Total Volume (ETH)", value: 8740, suffix: "" },
    { label: "Tingkat Keberhasilan", value: 99, suffix: ".2%" },
  ];

  return (
    <section
      ref={ref}
      style={{
        borderTop: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
        background: "var(--surface)",
        padding: "64px 40px",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 24,
        }}
      >
        {stats.map((s, i) => (
          <div key={i} style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(32px, 4vw, 52px)",
                fontWeight: 700,
                color: "var(--text-1)",
                letterSpacing: "-0.02em",
                lineHeight: 1,
              }}
            >
              {/* Kirimkan parameter status visible ke komponen Counter di bawah ini */}
              <Counter to={s.value} suffix={s.suffix} visible={visible} />
            </div>
            <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 8 }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── TESTIMONIALS ─────────────────────────────────────────────
function Testimonials() {
  const cards = [
    {
      name: "Raisa Anindita",
      role: "UI/UX Freelancer · Jakarta",
      body: "Pertama kali klien luar kota bayar full tanpa drama. Kontraknya transparan, dananya aman sejak awal. Ini yang seharusnya ada dari dulu.",
      init: "RA",
      color: "#1E3A5F",
    },
    {
      name: "Bima Wicaksono",
      role: "Fullstack Dev · Yogyakarta",
      body: "Saya pernah kena ghosting klien 3 kali. Sejak pakai Escrow3, belum pernah ada kejadian itu lagi. Milestone terbayar tepat waktu tiap saat.",
      init: "BW",
      color: "#0F4C3A",
    },
    {
      name: "Dita Permata",
      role: "Project Manager · Surabaya",
      body: "Manage 12 freelancer sekaligus jauh lebih mudah. Satu dashboard, semua kontrak kelihatan. Gas fee-nya kecil, jauh lebih hemat dari Upwork.",
      init: "DP",
      color: "#3B1F6A",
    },
  ];

  return (
    <section
      style={{ padding: "120px 40px", maxWidth: 1200, margin: "0 auto" }}
    >
      <div
        className="reveal"
        style={{
          marginBottom: 64,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 24,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 16,
            }}
          >
            Testimoni
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 3.5vw, 46px)",
              fontWeight: 700,
              letterSpacing: "-0.015em",
              color: "var(--text-1)",
              lineHeight: 1.1,
            }}
          >
            Kata Mereka yang
            <br />
            Sudah Merasakannya
          </h2>
        </div>
        <div style={{ fontSize: 13, color: "var(--text-2)", maxWidth: 280 }}>
          Lebih dari 3,200 profesional telah menggunakan Escrow3 untuk
          mengamankan pembayaran proyek mereka.
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 20,
        }}
      >
        {cards.map((c, i) => (
          <div
            key={i}
            className="reveal card-hover"
            style={{
              padding: "28px",
              borderRadius: "var(--r-lg)",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              display: "flex",
              flexDirection: "column",
              gap: 20,
              transitionDelay: `${i * 0.05}s`,
            }}
          >
            {/* Stars */}
            <div style={{ display: "flex", gap: 3 }}>
              {Array.from({ length: 5 }).map((_, j) => (
                <span key={j} style={{ color: "#F59E0B", fontSize: 13 }}>
                  ★
                </span>
              ))}
            </div>

            <p
              style={{
                fontSize: 14,
                color: "var(--text-2)",
                lineHeight: 1.7,
                flex: 1,
              }}
            >
              &ldquo;{c.body}&rdquo;
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                borderTop: "1px solid var(--border)",
                paddingTop: 18,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: c.color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.7)",
                }}
              >
                {c.init}
              </div>
              <div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--text-1)",
                  }}
                >
                  {c.name}
                </div>
                <div
                  style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}
                >
                  {c.role}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── FINAL CTA ────────────────────────────────────────────────
function FinalCTA({ onConnect }) {
  return (
    <section
      style={{ padding: "80px 40px 140px", maxWidth: 1200, margin: "0 auto" }}
    >
      <div
        className="reveal"
        style={{
          borderRadius: "var(--r-xl)",
          border: "1px solid rgba(0,229,160,0.18)",
          background:
            "linear-gradient(135deg, rgba(0,229,160,0.04) 0%, rgba(79,142,247,0.04) 50%, rgba(155,107,247,0.04) 100%)",
          padding: "80px 60px",
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* BG deco */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%,-50%)",
            width: 600,
            height: 300,
            borderRadius: "50%",
            background:
              "radial-gradient(ellipse, rgba(0,229,160,0.06) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 20,
            }}
          >
            Mulai Gratis
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(32px, 5vw, 64px)",
              fontWeight: 700,
              letterSpacing: "-0.015em",
              color: "var(--text-1)",
              lineHeight: 1.05,
              marginBottom: 20,
            }}
          >
            Transaksi Pertama Anda
            <br />
            Dimulai Hari Ini
          </h2>
          <p
            style={{
              fontSize: 16,
              color: "var(--text-2)",
              maxWidth: 480,
              margin: "0 auto 44px",
              lineHeight: 1.7,
            }}
          >
            Connect MetaMask, deploy kontrak escrow pertama Anda, dan rasakan
            perbedaannya. Gratis, tanpa registrasi, tanpa KYC.
          </p>

          <div
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              onClick={onConnect}
              style={{
                height: 56,
                padding: "0 36px",
                borderRadius: "var(--r-md)",
                background: "var(--green)",
                color: "#0A0F1E",
                fontWeight: 700,
                fontSize: 16,
                border: "none",
                cursor: "pointer",
                fontFamily: "var(--font-body)",
                transition: "opacity 0.2s, transform 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = "0.88";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = "1";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              Connect MetaMask
            </button>
            <a
              href="#"
              style={{
                height: 56,
                padding: "0 28px",
                borderRadius: "var(--r-md)",
                border: "1px solid var(--border-hi)",
                background: "transparent",
                color: "var(--text-2)",
                fontSize: 15,
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "var(--font-body)",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              Baca Dokumentasi →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────
function Footer() {
  return (
    <footer
      style={{ borderTop: "1px solid var(--border)", padding: "48px 40px" }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: "linear-gradient(135deg, var(--green), var(--blue))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 600,
              fontSize: 15,
              color: "var(--text-1)",
            }}
          >
            Escrow3
          </span>
        </div>
        <div
          style={{
            display: "flex",
            gap: 32,
            fontSize: 13,
            color: "var(--text-3)",
          }}
        >
          {[
            "Kontrak Terverifikasi",
            "Smart Contract Audit",
            "Docs",
            "GitHub",
          ].map((l, i) => (
            <a
              key={i}
              href="#"
              style={{
                color: "var(--text-3)",
                textDecoration: "none",
                transition: "color 0.2s",
              }}
              onMouseEnter={(e) => (e.target.style.color = "var(--text-1)")}
              onMouseLeave={(e) => (e.target.style.color = "var(--text-3)")}
            >
              {l}
            </a>
          ))}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-3)" }}>
          © 2025 Escrow3 · Built on Ethereum
        </div>
      </div>
    </footer>
  );
}

// ─── UTILS ────────────────────────────────────────────────────
const ETH_RATE = 50000000; // 1 ETH = Rp 50.000.000 (demo statis)
const idrToEth = (idr) => idr ? (parseFloat(idr) / ETH_RATE).toFixed(4) : "0.0000";
const ethToIdr = (eth) => eth ? Math.round(parseFloat(eth) * ETH_RATE).toLocaleString("id-ID") : "0";

// ─── STATUS BADGE ─────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    open:      { label: "Open",      bg: "rgba(155,107,247,0.12)", color: "#9B6BF7", dot: "#9B6BF7" },
    hired:     { label: "Berjalan",  bg: "rgba(79,142,247,0.12)",  color: "#4F8EF7", dot: "#4F8EF7" },
    completed: { label: "Selesai",   bg: "rgba(0,229,160,0.12)",   color: "#00E5A0", dot: "#00E5A0" },
  };
  const s = map[status] || map.open;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 999, background: s.bg, color: s.color, fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  );
}

// ─── POST JOB MODAL ───────────────────────────────────────────
function PostJobModal({ onClose, onSubmit, isLoading, jobTitle, setJobTitle, jobDesc, setJobDesc, jobBudget, setJobBudget, jobMilestones, setJobMilestones }) {
  const ethEq = idrToEth(jobBudget);
  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div style={{ position: "absolute", inset: 0, background: "rgba(6,13,26,0.85)", backdropFilter: "blur(12px)" }} onClick={onClose} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 600, maxHeight: "90vh", overflowY: "auto", background: "#0D1526", borderRadius: 24, border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 40px 80px rgba(0,0,0,0.6)" }}>
        {/* Header */}
        <div style={{ padding: "28px 32px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "var(--text-1)", marginBottom: 6 }}>Pasang Lowongan Baru</h2>
            <p style={{ fontSize: 13, color: "var(--text-2)" }}>Dana akan dikonversi ke ETH dan dikunci dalam Escrow Smart Contract.</p>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, width: 32, height: 32, color: "var(--text-2)", cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✕</button>
        </div>

        <form onSubmit={onSubmit} style={{ padding: "24px 32px 32px", display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 8 }}>Judul Pekerjaan</label>
            <input type="text" placeholder="Misal: Desain UI Mobile App E-Commerce..." value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} disabled={isLoading} required />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 8 }}>Deskripsi Detail Tugas</label>
            <textarea placeholder="Jelaskan ruang lingkup kerja, deliverable, dan ekspektasi Anda..." value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} disabled={isLoading} style={{ width: "100%", height: 120, padding: "12px 16px", background: "rgba(13,21,38,0.9)", border: "1px solid var(--border-hi)", borderRadius: 8, color: "var(--text-1)", outline: "none", fontSize: 14, resize: "none", fontFamily: "var(--font-body)", transition: "border-color 0.2s" }} required />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 8 }}>Anggaran (Rupiah)</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)", fontSize: 13, fontWeight: 600, pointerEvents: "none" }}>Rp</span>
                <input type="number" placeholder="5.000.000" value={jobBudget} onChange={(e) => setJobBudget(e.target.value)} disabled={isLoading} style={{ paddingLeft: 40 }} required />
              </div>
              {jobBudget && (
                <div style={{ fontSize: 11, color: "var(--green)", marginTop: 6, fontWeight: 500 }}>
                  ≈ {ethEq} ETH <span style={{ color: "var(--text-3)" }}>· Kurs Rp50Jt/ETH</span>
                </div>
              )}
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 8 }}>Total Milestone</label>
              <input type="number" min="1" placeholder="Contoh: 3" value={jobMilestones} onChange={(e) => setJobMilestones(e.target.value)} disabled={isLoading} required />
            </div>
          </div>

          {/* Preview box */}
          {jobBudget && jobMilestones && (
            <div style={{ padding: "14px 18px", borderRadius: 10, background: "rgba(0,229,160,0.04)", border: "1px solid rgba(0,229,160,0.15)", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              {[
                { label: "Total Anggaran", value: `Rp ${parseFloat(jobBudget).toLocaleString("id-ID")}` },
                { label: "Per Milestone", value: `Rp ${Math.round(parseFloat(jobBudget) / parseInt(jobMilestones)).toLocaleString("id-ID")}` },
                { label: "Setara Kripto", value: `${ethEq} ETH` },
              ].map((item, i) => (
                <div key={i} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{item.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--green)" }}>{item.value}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ height: 48, borderRadius: 10, background: "transparent", border: "1px solid var(--border-hi)", color: "var(--text-2)", fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-body)" }}>Batalkan</button>
            <button type="submit" disabled={isLoading} style={{ height: 48, borderRadius: 10, background: "var(--green)", color: "#0A0F1E", fontSize: 14, fontWeight: 700, border: "none", cursor: isLoading ? "not-allowed" : "pointer", fontFamily: "var(--font-body)", opacity: isLoading ? 0.6 : 1 }}>
              {isLoading ? "Memproses..." : "Tayangkan Lowongan →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── PROPOSAL MODAL ───────────────────────────────────────────
function ProposalModal({ job, onClose, onSubmit, isLoading, bidAmount, setBidAmount, coverLetter, setCoverLetter }) {
  const clientBudgetIdr = parseFloat(job.budget_eth) * ETH_RATE;
  const bidEth = idrToEth(bidAmount);
  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{ position: "absolute", inset: 0, background: "rgba(6,13,26,0.85)", backdropFilter: "blur(12px)" }} onClick={onClose} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", background: "#0D1526", borderRadius: 24, border: "1px solid rgba(155,107,247,0.25)", boxShadow: "0 40px 80px rgba(0,0,0,0.6), 0 0 60px rgba(155,107,247,0.06)" }}>
        <div style={{ padding: "28px 32px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "var(--text-1)", marginBottom: 6 }}>Ajukan Proposal</h2>
            <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.5 }}>
              Melamar: <strong style={{ color: "var(--purple)" }}>{job.title}</strong>
            </p>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, width: 32, height: 32, color: "var(--text-2)", cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✕</button>
        </div>

        {/* Job budget reference */}
        <div style={{ margin: "16px 32px 0", padding: "12px 16px", borderRadius: 10, background: "rgba(155,107,247,0.06)", border: "1px solid rgba(155,107,247,0.15)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "var(--text-2)" }}>Anggaran klien</span>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--purple)" }}>Rp {clientBudgetIdr.toLocaleString("id-ID")}</span>
            <span style={{ fontSize: 11, color: "var(--text-3)", marginLeft: 6 }}>({job.budget_eth} ETH)</span>
          </div>
        </div>

        <form onSubmit={onSubmit} style={{ padding: "20px 32px 32px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 8 }}>Harga Penawaran Anda (Rupiah)</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)", fontSize: 13, fontWeight: 600, pointerEvents: "none" }}>Rp</span>
              <input type="number" placeholder={`Maks. ${clientBudgetIdr.toLocaleString("id-ID")}`} value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} required style={{ paddingLeft: 40 }} />
            </div>
            {bidAmount && (
              <div style={{ fontSize: 11, color: "var(--purple)", marginTop: 6, fontWeight: 500 }}>
                ≈ {bidEth} ETH <span style={{ color: "var(--text-3)" }}>· Kurs Rp50Jt/ETH</span>
              </div>
            )}
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", display: "block", marginBottom: 8 }}>Surat Lamaran</label>
            <textarea placeholder="Jelaskan pengalaman relevan, pendekatan kerja, dan mengapa Anda kandidat terbaik..." value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} style={{ width: "100%", height: 140, padding: "12px 16px", background: "rgba(13,21,38,0.9)", border: "1px solid var(--border-hi)", borderRadius: 8, color: "var(--text-1)", outline: "none", fontSize: 14, resize: "none", fontFamily: "var(--font-body)" }} required />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <button type="button" onClick={onClose} style={{ height: 48, borderRadius: 10, background: "transparent", border: "1px solid var(--border-hi)", color: "var(--text-2)", fontSize: 14, cursor: "pointer", fontFamily: "var(--font-body)" }}>Batal</button>
            <button type="submit" disabled={isLoading} style={{ height: 48, borderRadius: 10, background: "var(--purple)", color: "white", fontSize: 14, fontWeight: 700, border: "none", cursor: isLoading ? "not-allowed" : "pointer", fontFamily: "var(--font-body)", opacity: isLoading ? 0.6 : 1 }}>
              {isLoading ? "Mengirim..." : "Kirim Proposal →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── JOB CARD ─────────────────────────────────────────────────
function JobCard({ job, account, isLoading, onApply, onHireFreelancer }) {
  const [expanded, setExpanded] = useState(false);
  const isMyJob = job.client_address === account.toLowerCase();
  const idrBudget = ethToIdr(job.budget_eth);

  return (
    <div
      style={{ borderRadius: 18, border: isMyJob ? "1px solid rgba(0,229,160,0.2)" : "1px solid var(--border)", background: "var(--surface)", overflow: "hidden", transition: "border-color 0.25s, box-shadow 0.25s" }}
      onMouseEnter={(e) => { if (!isMyJob) e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.25)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = isMyJob ? "rgba(0,229,160,0.2)" : "var(--border)"; e.currentTarget.style.boxShadow = "none"; }}
    >
      <div style={{ padding: "24px 28px" }}>
        {/* Top row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 14 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
              <StatusBadge status={job.status} />
              {isMyJob && (
                <span style={{ fontSize: 10, fontWeight: 600, padding: "3px 8px", borderRadius: 999, background: "rgba(0,229,160,0.08)", color: "var(--green)", border: "1px solid rgba(0,229,160,0.2)" }}>Lowongan Anda</span>
              )}
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.01em", lineHeight: 1.3, marginBottom: 4 }}>{job.title}</h3>
            <p style={{ fontSize: 12, color: "var(--text-3)" }}>
              Klien: <span style={{ color: "var(--text-2)" }}>{job.profiles?.display_name || "Anonim"}</span>
              <span style={{ margin: "0 8px", opacity: 0.4 }}>·</span>
              {job.total_milestones} milestone
            </p>
          </div>
          {/* Budget */}
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--green)", fontFamily: "var(--font-display)", lineHeight: 1 }}>
              Rp {parseFloat(idrBudget.replace(/\./g, ""))?.toLocaleString("id-ID") || idrBudget}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>{job.budget_eth} ETH</div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>Rp {Math.round(parseFloat(job.budget_eth) * ETH_RATE / job.total_milestones).toLocaleString("id-ID")} / milestone</div>
          </div>
        </div>

        {/* Description */}
        <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.65, marginBottom: 16, display: "-webkit-box", WebkitLineClamp: expanded ? "none" : 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {job.description}
        </p>
        {job.description?.length > 120 && (
          <button type="button" onClick={() => setExpanded(!expanded)} style={{ fontSize: 12, color: "var(--blue)", background: "none", border: "none", cursor: "pointer", padding: 0, marginBottom: 16, fontFamily: "var(--font-body)" }}>
            {expanded ? "Tampilkan lebih sedikit ↑" : "Baca selengkapnya ↓"}
          </button>
        )}

        {/* Escrow link */}
        {job.escrow_contract_address && (
          <div style={{ padding: "10px 14px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 11, color: "var(--text-3)", fontFamily: "monospace" }}>⛓ {job.escrow_contract_address.slice(0, 16)}...</span>
            <a href={`/project/${job.escrow_contract_address}`} style={{ fontSize: 12, fontWeight: 600, color: "var(--blue)", textDecoration: "none" }}>Buka Workspace →</a>
          </div>
        )}

        {/* Actions */}
        {job.status === "open" && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
            {isMyJob ? (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B9DC0" strokeWidth="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-2)" }}>Proposal Masuk <span style={{ background: "rgba(0,229,160,0.1)", color: "var(--green)", padding: "1px 7px", borderRadius: 999, fontSize: 11, marginLeft: 4 }}>{job.proposals?.length || 0}</span></span>
                </div>
                {job.proposals?.length === 0 && (
                  <p style={{ fontSize: 13, color: "var(--text-3)", textAlign: "center", padding: "16px 0" }}>Belum ada pelamar. Lowongan Anda masih tayang.</p>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {job.proposals?.map((prop) => (
                    <div key={prop.id} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", padding: "14px 16px", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-1)", marginBottom: 4 }}>@{prop.profiles?.display_name || "Freelancer"}</p>
                        <p style={{ fontSize: 12, color: "var(--text-2)", fontStyle: "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>&ldquo;{prop.cover_letter}&rdquo;</p>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--purple)", marginBottom: 4 }}>Rp {Math.round(prop.bid_amount_eth * ETH_RATE).toLocaleString("id-ID")}</div>
                        <div style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 8 }}>{prop.bid_amount_eth} ETH</div>
                        <button type="button" onClick={() => onHireFreelancer(job.id, prop.freelancer_address, job.total_milestones)} disabled={isLoading}
                          style={{ padding: "5px 14px", borderRadius: 6, background: "var(--green)", color: "#0A0F1E", border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "var(--font-body)" }}>
                          Pekerjakan →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="button" onClick={() => onApply(job)}
                  style={{ padding: "10px 22px", borderRadius: 10, background: "rgba(155,107,247,0.08)", border: "1px solid rgba(155,107,247,0.25)", color: "var(--purple)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)", transition: "background 0.2s" }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "rgba(155,107,247,0.15)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "rgba(155,107,247,0.08)"}
                >
                  Ajukan Proposal →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────
function Dashboard({
  account, profile, jobs, isLoading,
  jobTitle, jobDesc, jobBudget, jobMilestones,
  setJobTitle, setJobDesc, setJobBudget, setJobMilestones,
  onPostJob, onDisconnect,
  activeBidJob, setActiveBidJob,
  coverLetter, setCoverLetter,
  bidAmount, setBidAmount,
  onPostProposal, onHireFreelancer,
}) {
  const [marketFilter, setMarketFilter] = useState("all");
  const [showPostModal, setShowPostModal] = useState(false);

  const handlePostJobWrapped = async (e) => {
    await onPostJob(e);
    setShowPostModal(false);
  };

  const filteredJobs = jobs.filter((j) => marketFilter === "all" || j.status === marketFilter);
  const counts = {
    all: jobs.length,
    open: jobs.filter((j) => j.status === "open").length,
    hired: jobs.filter((j) => j.status === "hired").length,
    completed: jobs.filter((j) => j.status === "completed").length,
  };

  return (
    <main style={{ minHeight: "100vh", background: "var(--ink)", color: "var(--text-1)", fontFamily: "var(--font-body)" }}>
      {/* ── HEADER */}
      <header style={{ borderBottom: "1px solid var(--border)", padding: "0 40px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 50, background: "rgba(10,15,30,0.9)", backdropFilter: "blur(16px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg, var(--green), var(--blue))", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0A0F1E" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
          </div>
          <span style={{ fontFamily: "var(--font-body)", fontWeight: 600, fontSize: 16, color: "var(--text-1)" }}>Escrow3</span>
          <span style={{ fontSize: 12, color: "var(--text-3)", marginLeft: 2 }}>/ Marketplace</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 13, color: "var(--text-2)" }}>
            Halo, <strong style={{ color: "var(--text-1)" }}>{profile?.display_name}</strong>
          </span>
          <div style={{ height: 20, width: 1, background: "var(--border)" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 999, background: "rgba(0,229,160,0.07)", border: "1px solid rgba(0,229,160,0.18)", fontSize: 12, fontFamily: "monospace", color: "var(--green)" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", animation: "pulseRing 2s infinite" }} />
            {account.slice(0, 6)}...{account.slice(-4)}
          </div>
          <button
            onClick={() => setShowPostModal(true)}
            style={{ height: 36, padding: "0 18px", borderRadius: 10, background: "var(--green)", color: "#0A0F1E", fontWeight: 700, fontSize: 13, border: "none", cursor: "pointer", fontFamily: "var(--font-body)", display: "flex", alignItems: "center", gap: 6, transition: "opacity 0.2s" }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = "0.85"}
            onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Pasang Lowongan
          </button>
          <button onClick={onDisconnect} style={{ fontSize: 12, color: "var(--text-3)", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-body)", transition: "color 0.2s" }}
            onMouseEnter={(e) => e.target.style.color = "#F87171"}
            onMouseLeave={(e) => e.target.style.color = "var(--text-3)"}
          >Keluar</button>
        </div>
      </header>

      {/* ── HERO STATS BAR */}
      <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "20px 40px" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "var(--text-1)", letterSpacing: "-0.01em", marginBottom: 4 }}>Papan Lowongan Kerja</h1>
            <p style={{ fontSize: 13, color: "var(--text-2)" }}>Semua transaksi diamankan oleh Smart Contract Escrow3 · Pembayaran dijamin</p>
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            {[
              { label: "Total Lowongan", value: jobs.length },
              { label: "Open For Bid", value: counts.open },
              { label: "Proyek Berjalan", value: counts.hired },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: "var(--text-1)", fontFamily: "var(--font-display)" }}>{s.value}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── FILTER TABS */}
      <div style={{ borderBottom: "1px solid var(--border)", padding: "0 40px", background: "rgba(255,255,255,0.01)" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", gap: 0 }}>
          {[
            { id: "all",       label: "Semua Lowongan" },
            { id: "open",      label: "Open For Bid"   },
            { id: "hired",     label: "Berjalan"        },
            { id: "completed", label: "Selesai"         },
          ].map((tab) => (
            <button key={tab.id} type="button" onClick={() => setMarketFilter(tab.id)}
              style={{ padding: "14px 20px", border: "none", background: "transparent", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-body)", color: marketFilter === tab.id ? "var(--text-1)" : "var(--text-3)", borderBottom: marketFilter === tab.id ? "2px solid var(--green)" : "2px solid transparent", transition: "color 0.2s", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 8 }}
            >
              {tab.label}
              <span style={{ fontSize: 10, padding: "1px 7px", borderRadius: 999, background: marketFilter === tab.id ? "rgba(0,229,160,0.12)" : "rgba(255,255,255,0.05)", color: marketFilter === tab.id ? "var(--green)" : "var(--text-3)" }}>
                {counts[tab.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── JOB BOARD (FULL WIDTH) */}
      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "32px 40px 80px" }}>
        {filteredJobs.length === 0 ? (
          <div style={{ border: "1px dashed var(--border-hi)", borderRadius: 18, padding: "64px 32px", textAlign: "center", color: "var(--text-3)" }}>
            <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.4 }}>◈</div>
            <p style={{ fontSize: 16, fontWeight: 500, color: "var(--text-2)", marginBottom: 8 }}>Belum ada lowongan di kategori ini</p>
            <p style={{ fontSize: 13 }}>
              {marketFilter === "open" ? "Jadilah yang pertama memasang lowongan." : "Coba kategori lain."}
            </p>
            {marketFilter !== "all" && (
              <button onClick={() => setShowPostModal(true)} style={{ marginTop: 20, padding: "10px 24px", borderRadius: 10, background: "var(--green)", color: "#0A0F1E", border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-body)" }}>+ Pasang Lowongan Baru</button>
            )}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(480px, 1fr))", gap: 20 }}>
            {filteredJobs.map((job) => (
              <JobCard key={job.id} job={job} account={account} isLoading={isLoading}
                onApply={(j) => setActiveBidJob(j)}
                onHireFreelancer={onHireFreelancer}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── MODALS */}
      {showPostModal && (
        <PostJobModal
          onClose={() => setShowPostModal(false)}
          onSubmit={handlePostJobWrapped}
          isLoading={isLoading}
          jobTitle={jobTitle} setJobTitle={setJobTitle}
          jobDesc={jobDesc} setJobDesc={setJobDesc}
          jobBudget={jobBudget} setJobBudget={setJobBudget}
          jobMilestones={jobMilestones} setJobMilestones={setJobMilestones}
        />
      )}
      {activeBidJob && (
        <ProposalModal
          job={activeBidJob}
          onClose={() => setActiveBidJob(null)}
          onSubmit={onPostProposal}
          isLoading={isLoading}
          bidAmount={bidAmount} setBidAmount={setBidAmount}
          coverLetter={coverLetter} setCoverLetter={setCoverLetter}
        />
      )}
    </main>
  );
}


export default function Home() {
  // 1. State Identitas & Web3 Base
  const [account, setAccount] = useState("");
  const [freelancerAddress, setFreelancerAddress] = useState("");
  const [profile, setProfile] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [registerName, setRegisterName] = useState("");
  const [registerBio, setRegisterBio] = useState("");
  const [registerSkills, setRegisterSkills] = useState("");
  const [milestones, setMilestones] = useState("");
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // 2. State Fitur Marketplace Supabase
  const [jobs, setJobs] = useState([]);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobBudget, setJobBudget] = useState("");
  const [jobMilestones, setJobMilestones] = useState("");
  const [activeBidJob, setActiveBidJob] = useState(null); // Menyimpan lowongan yang sedang dilamar
  const [coverLetter, setCoverLetter] = useState("");
  const [bidAmount, setBidAmount] = useState("");

  // Aktifkan scroll reveal animation hook
  useReveal();

  // 3. Fungsi Koneksi Wallet + Deteksi Akun Supabase Automatically
  const connectWallet = async () => {
    try {
      if (!window.ethereum) return alert("Silakan instal MetaMask!");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      setAccount(address);

      // PINTAR: Cek ketersediaan profil di Supabase
      const { data: existingProfile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("wallet_address", address.toLowerCase())
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Gagal memindai database:", error);
      }

      if (!existingProfile) {
        // Pengguna Baru -> Arahkan ke Form Pengisian Profil
        setShowOnboarding(true);
      } else {
        // Pengguna Lama -> Langsung Berikan Akses Masuk
        setProfile(existingProfile);
        loadAllProjects();
      }
    } catch (error) {
      console.error("Koneksi gagal:", error);
    }
  };

  // 4. Fungsi Registrasi Profil Baru (Simpan Data ke Supabase)
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!registerName.trim()) return alert("Nama tampilan tidak boleh kosong!");

    try {
      setIsLoading(true);
      const skillsArray = registerSkills
        ? registerSkills.split(",").map((s) => s.trim())
        : [];

      const { error } = await supabase.from("profiles").insert([
        {
          wallet_address: account.toLowerCase(),
          display_name: registerName,
          bio: registerBio,
          skills: skillsArray,
        },
      ]);

      if (error) throw error;

      alert("Akun Hybrid Web3 berhasil diaktivasi!");
      setProfile({
        wallet_address: account.toLowerCase(),
        display_name: registerName,
        bio: registerBio,
        skills: skillsArray,
      });
      setShowOnboarding(false);
      loadAllProjects();
    } catch (error) {
      console.error("Gagal menyimpan profil:", error);
      alert("Terjadi kesalahan saat menyimpan profil.");
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Fungsi Membaca Riwayat Kontrak On-Chain dari Blockchain Factory
  const loadAllProjects = async () => {
    try {
      if (window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const factoryContract = new ethers.Contract(
          factoryAddress,
          factoryABI,
          provider,
        );
        const allProjects = await factoryContract.getAllProjects();
        setProjects([...allProjects].reverse());
      }
    } catch (error) {
      console.error("Gagal memuat proyek:", error);
    }
  };

  // 6. Fungsi Membaca Daftar Lowongan Kerja Nyata dari Supabase Cloud
  const loadAllJobs = async () => {
    try {
      const { data, error } = await supabase
        .from("jobs")
        // Mengambil data lowongan, nama klien, dan relasi daftar proposal masuk
        .select(
          "*, profiles!client_address(display_name), proposals(*, profiles(display_name))",
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      setJobs(data || []);
    } catch (error) {
      console.error("Gagal memuat papan lowongan:", error);
    }
  };

  // 7. Fungsi Memposting Iklan Lowongan Kerja Baru (Web2 Form Handler)
  const handlePostJob = async (e) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDesc.trim() || !jobBudget || !jobMilestones) {
      return alert("Mohon lengkapi seluruh formulir lowongan!");
    }

    try {
      setIsLoading(true);
      const { error } = await supabase.from("jobs").insert([
        {
          client_address: account.toLowerCase(),
          title: jobTitle,
          description: jobDesc,
          budget_eth: parseFloat(jobBudget) / 50000000,
          total_milestones: parseInt(jobMilestones),
          status: "open",
        },
      ]);

      if (error) throw error;

      alert("Lowongan Kerja Konkrit Berhasil Ditayangkan!");
      setJobTitle("");
      setJobDesc("");
      setJobBudget("");
      setJobMilestones("");
      loadAllJobs(); // Segarkan isi papan marketplace
    } catch (error) {
      console.error("Gagal menayangkan lowongan:", error);
      alert("Sistem gagal memproses penayangan lowongan.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePostProposal = async (e) => {
    e.preventDefault();
    if (!coverLetter.trim() || !bidAmount)
      return alert("Mohon isi seluruh data penawaran!");

    try {
      setIsLoading(true);
      const { error } = await supabase.from("proposals").insert([
        {
          job_id: activeBidJob.id,
          freelancer_address: account.toLowerCase(),
          cover_letter: coverLetter,
          bid_amount_eth: parseFloat(bidAmount) / 50000000,
        },
      ]);

      if (error) throw error;

      alert("Proposal penawaran Anda berhasil dikirim ke Klien!");
      setCoverLetter("");
      setBidAmount("");
      setActiveBidJob(null); // Tutup form penawaran
      loadAllJobs(); // Refresh papan lowongan
    } catch (error) {
      console.error("Gagal mengirim proposal:", error);
      alert("Anda sudah mengirimkan proposal ke lowongan ini sebelumnya.");
    } finally {
      setIsLoading(false);
    }
  };

  // 8. Fungsi Pembuat Kontrak Otomatis (Lama - Tetap Dijaga Keberadaannya)
  const createNewProject = async (e) => {
    e.preventDefault();
    if (!freelancerAddress || !milestones) return alert("Isi semua data!");
    try {
      setIsLoading(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const factoryContract = new ethers.Contract(
        factoryAddress,
        factoryABI,
        signer,
      );
      const tx = await factoryContract.createProject(
        freelancerAddress,
        milestones,
      );
      await tx.wait();
      alert("Proyek Escrow berhasil dicetak di Blockchain!");
      setFreelancerAddress("");
      setMilestones("");
      loadAllProjects();
    } catch (error) {
      console.error("Gagal membuat proyek:", error);
      alert("Transaksi gagal! Cek konsol untuk detail.");
    } finally {
      setIsLoading(false);
    }
  };

  // 8.2 Fungsi Hibrida: Cetak Blockchain + Update Database Supabase Otomatis
  const handleHireFreelancer = async (
    jobId,
    freelancerAddr,
    totalMilestones,
  ) => {
    try {
      setIsLoading(true);
      if (!window.ethereum) return alert("Silakan instal MetaMask!");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const factoryContract = new ethers.Contract(
        factoryAddress,
        factoryABI,
        signer,
      );

      // 1. Eksekusi Cetak Kontrak Escrow Baru di Blockchain Sepolia
      alert(
        "Metamask akan terbuka. Silakan setujui gas fee untuk mencetak Smart Contract Escrow proyek ini...",
      );
      const tx = await factoryContract.createProject(
        freelancerAddr,
        parseInt(totalMilestones),
      );

      alert("Menunggu konfirmasi jaringan Blockchain (Block Confirmation)...");
      await tx.wait();

      // 2. Ambil Alamat Kontrak Terakhir yang Baru Saja Terlahir dari Pabrik
      const allProjects = await factoryContract.getAllProjects();
      const latestEscrowAddress = allProjects[allProjects.length - 1];

      // 3. Suntikkan Alamat Kontrak Baru & Amankan Status Lowongan ke Supabase Cloud
      const { error } = await supabase
        .from("jobs")
        .update({
          status: "hired",
          freelancer_address: freelancerAddr.toLowerCase(),
          escrow_contract_address: latestEscrowAddress,
        })
        .eq("id", jobId);

      if (error) throw error;

      alert(
        `🎉 SUKSES BESAR!\nFreelancer resmi dipekerjakan.\nSmart Contract Escrow ter-deploy pada alamat:\n${latestEscrowAddress}`,
      );

      // 4. Segarkan Seluruh Tampilan Data Web2 & Web3
      loadAllProjects();
      loadAllJobs();
    } catch (error) {
      console.error("Gagal melakukan proses perekrutan:", error);
      alert("Transaksi dibatalkan atau terjadi kegagalan jaringan.");
    } finally {
      setIsLoading(false);
    }
  };

  // 9. Sistem Sinkronisasi Efek (Sudah Di-fix Bebas Eror Linter)
  useEffect(() => {
    const fetchProjects = async () => {
      if (account) {
        await loadAllProjects();
      }
    };
    fetchProjects();
  }, [account]);

  useEffect(() => {
    const fetchJobs = async () => {
      if (account && !showOnboarding) {
        await loadAllJobs();
      }
    };
    fetchJobs();
  }, [account, showOnboarding]);

  // ─── RENDERING LAYER 1: HALAMAN ONBOARDING IDENTITAS BARU ───────────
  if (account && showOnboarding) {
    return (
      <>
        <style>{GLOBAL_CSS}</style>
        <main
          style={{
            minHeight: "100vh",
            background: "var(--ink)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px 24px",
          }}
        >
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border-hi)",
              borderRadius: "var(--r-xl)",
              padding: 40,
              maxWidth: 480,
              width: "100%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
              animation: "fadeUp 0.5s ease",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: 32 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "var(--green)",
                  background: "rgba(0,229,160,0.06)",
                  border: "1px solid rgba(0,229,160,0.2)",
                  padding: "4px 10px",
                  borderRadius: 999,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Identity Setup
              </span>
              <h2
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 28,
                  fontWeight: 700,
                  color: "var(--text-1)",
                  marginTop: 12,
                }}
              >
                Aktivasi Akun Anda
              </h2>
              <p
                style={{
                  fontSize: 13,
                  color: "var(--text-2)",
                  marginTop: 6,
                  lineHeight: 1.5,
                }}
              >
                Dompet terhubung! Sempurnakan profil fleksibel Anda untuk mulai
                menjelajah marketplace.
              </p>
            </div>

            <form
              onSubmit={handleRegister}
              style={{ display: "flex", flexDirection: "column", gap: 20 }}
            >
              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "var(--text-2)",
                    display: "block",
                    marginBottom: 8,
                  }}
                >
                  Nama Tampilan / Perusahaan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Bima Wicaksono atau PT Kreasi"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "var(--text-2)",
                    display: "block",
                    marginBottom: 8,
                  }}
                >
                  Bio Singkat Profesional
                </label>
                <textarea
                  placeholder="Ceritakan keahlian Anda atau layanan yang Anda cari..."
                  value={registerBio}
                  onChange={(e) => setRegisterBio(e.target.value)}
                  style={{ height: 90, resize: "none" }}
                />
              </div>
              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "var(--text-2)",
                    display: "block",
                    marginBottom: 8,
                  }}
                >
                  Keahlian / Tag Kategori (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: React, Solidity, UI Design"
                  value={registerSkills}
                  onChange={(e) => setRegisterSkills(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                style={{
                  height: 48,
                  borderRadius: "var(--r-md)",
                  background: "var(--green)",
                  color: "#0A0F1E",
                  fontWeight: 700,
                  fontSize: 14,
                  border: "none",
                  cursor: isLoading ? "not-allowed" : "pointer",
                  marginTop: 8,
                  transition: "opacity 0.2s",
                }}
              >
                {isLoading
                  ? "Menyimpan Identitas..."
                  : "Aktifkan Profil Fleksibel →"}
              </button>
            </form>
          </div>
        </main>
      </>
    );
  }

  // ─── RENDERING LAYER 2: DASHBOARD UTAMA MARKETPLACE HYBRID ──────────
  if (account && !showOnboarding) {
    return (
      <>
        <style>{GLOBAL_CSS}</style>
        <Dashboard
          account={account}
          profile={profile}
          jobs={jobs}
          isLoading={isLoading}
          jobTitle={jobTitle}
          jobDesc={jobDesc}
          jobBudget={jobBudget}
          jobMilestones={jobMilestones}
          setJobTitle={setJobTitle}
          setJobDesc={setJobDesc}
          setJobBudget={setJobBudget}
          setJobMilestones={setJobMilestones}
          onPostJob={handlePostJob}
          onDisconnect={() => {
            setAccount("");
            setProfile(null);
          }}
          projects={projects}
          onSubmit={createNewProject}
          onPostProposal={handlePostProposal}
          activeBidJob={activeBidJob}
          setActiveBidJob={setActiveBidJob}
          coverLetter={coverLetter}
          setCoverLetter={setCoverLetter}
          bidAmount={bidAmount}
          setBidAmount={setBidAmount}
          onHireFreelancer={handleHireFreelancer}
        />
      </>
    );
  }

  // ─── RENDERING LAYER 3: LANDING PAGE EDUKATIF (KONDISI AWAL) ────────
  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <div style={{ background: "var(--ink)", minHeight: "100vh" }}>
        <Navbar onConnect={connectWallet} />
        <Hero onConnect={connectWallet} />
        <MarqueeTicker />
        <FeatureGrid />
        <VisualSection />
        <StatsRow />
        <Testimonials />
        <FinalCTA onConnect={connectWallet} />
        <Footer />
      </div>
    </>
  );
}