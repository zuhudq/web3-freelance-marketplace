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

  /* ── Mobile Responsive */
  .hide-mobile { display: flex !important; }
  .show-mobile { display: none !important; }
  .visual-grid { grid-template-columns: minmax(0,1fr) minmax(0,1.1fr) !important; }

  @media (max-width: 768px) {
    .hide-mobile { display: none !important; }
    .show-mobile { display: flex !important; }
    .visual-grid { grid-template-columns: 1fr !important; }
  }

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
// ─── NAVBAR ───────────────────────────────────────────────────
function Navbar({ onConnect }) {
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const fn = () => setSolid(window.scrollY > 60);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const links = [
    { label: "Platform", href: "#platform" },
    { label: "Cara Kerja", href: "#howitworks" },
    { label: "Fitur", href: "#features" },
    { label: "Testimoni", href: "#testimonials" },
  ];

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        padding: "0 clamp(20px,4vw,48px)",
        height: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: solid ? "rgba(10,15,30,0.92)" : "transparent",
        backdropFilter: solid ? "blur(20px)" : "none",
        borderBottom: solid
          ? "1px solid var(--border)"
          : "1px solid transparent",
        transition: "all 0.3s",
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 7,
            background: "linear-gradient(135deg,#00E5A0,#4F8EF7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0A0F1E"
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

      {/* Desktop links */}
      <div
        style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 13 }}
        className="hide-mobile"
      >
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            style={{
              color: "var(--text-2)",
              textDecoration: "none",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.target.style.color = "var(--text-1)")}
            onMouseLeave={(e) => (e.target.style.color = "var(--text-2)")}
          >
            {l.label}
          </a>
        ))}
      </div>

      {/* Desktop CTA */}
      <button
        onClick={onConnect}
        className="hide-mobile"
        style={{
          height: 36,
          padding: "0 18px",
          borderRadius: 8,
          border: "1px solid rgba(0,229,160,0.35)",
          background: "rgba(0,229,160,0.06)",
          color: "var(--green)",
          fontSize: 13,
          fontWeight: 500,
          cursor: "pointer",
          fontFamily: "var(--font-body)",
          transition: "all 0.2s",
          display: "flex",
          alignItems: "center",
          gap: 7,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(0,229,160,0.14)";
          e.currentTarget.style.borderColor = "rgba(0,229,160,0.6)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "rgba(0,229,160,0.06)";
          e.currentTarget.style.borderColor = "rgba(0,229,160,0.35)";
        }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
        </svg>
        Connect Wallet
      </button>

      {/* Mobile hamburger */}
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className="show-mobile"
        style={{
          background: "none",
          border: "none",
          color: "var(--text-1)",
          cursor: "pointer",
          padding: 8,
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {menuOpen ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </>
          ) : (
            <>
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </>
          )}
        </svg>
      </button>

      {/* Mobile menu dropdown */}
      {menuOpen && (
        <div
          style={{
            position: "absolute",
            top: 60,
            left: 0,
            right: 0,
            background: "rgba(10,15,30,0.98)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid var(--border)",
            padding: "20px 24px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              style={{
                color: "var(--text-2)",
                textDecoration: "none",
                fontSize: 15,
                padding: "10px 0",
                borderBottom: "1px solid var(--border)",
              }}
            >
              {l.label}
            </a>
          ))}
          <button
            onClick={() => {
              onConnect();
              setMenuOpen(false);
            }}
            style={{
              marginTop: 16,
              height: 44,
              borderRadius: 8,
              background: "var(--green)",
              color: "#0A0F1E",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontFamily: "var(--font-body)",
            }}
          >
            Connect Wallet
          </button>
        </div>
      )}
    </nav>
  );
}

// ─── DATA ──────────────────────────────────────────────────────
const words = ["Freelancer.", "Developer.", "Designer.", "Klien."];

// ─── FLOATING 3D SHIELD SVG ───────────────────────────────────
function Shield3D({ style }) {
  return (
    <div style={{ position: "absolute", pointerEvents: "none", ...style }}>
      <svg
        width="220"
        height="260"
        viewBox="0 0 220 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Shield body - main face */}
        <path
          d="M110 8L200 42V110C200 168 158 215 110 232C62 215 20 168 20 110V42L110 8Z"
          fill="url(#shieldGrad)"
          stroke="rgba(0,229,160,0.4)"
          strokeWidth="1"
        />
        {/* Inner shield highlight */}
        <path
          d="M110 28L184 57V110C184 158 148 199 110 214C72 199 36 158 36 110V57L110 28Z"
          fill="rgba(0,229,160,0.04)"
          stroke="rgba(0,229,160,0.15)"
          strokeWidth="0.8"
        />
        {/* Checkmark */}
        <path
          d="M78 120L100 142L142 98"
          stroke="#00E5A0"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Reflection on left edge */}
        <path
          d="M20 42L110 8L110 28L36 57V110C36 158 72 199 110 214V232C62 215 20 168 20 110V42Z"
          fill="rgba(255,255,255,0.03)"
        />
        {/* Top glow line */}
        <path
          d="M110 8L200 42"
          stroke="rgba(0,229,160,0.6)"
          strokeWidth="1.5"
        />
        <defs>
          <linearGradient
            id="shieldGrad"
            x1="20"
            y1="8"
            x2="200"
            y2="232"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="rgba(0,229,160,0.12)" />
            <stop offset="100%" stopColor="rgba(79,142,247,0.06)" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

// ─── FLOATING ORBIT RING ──────────────────────────────────────
function OrbitRing({ style }) {
  return (
    <div style={{ position: "absolute", pointerEvents: "none", ...style }}>
      <svg width="300" height="300" viewBox="0 0 300 300" fill="none">
        <ellipse
          cx="150"
          cy="150"
          rx="140"
          ry="50"
          stroke="rgba(0,229,160,0.15)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
        <ellipse
          cx="150"
          cy="150"
          rx="140"
          ry="50"
          stroke="rgba(79,142,247,0.1)"
          strokeWidth="0.5"
          transform="rotate(60 150 150)"
        />
        <circle cx="150" cy="100" r="6" fill="rgba(0,229,160,0.5)" />
        <circle cx="280" cy="165" r="4" fill="rgba(79,142,247,0.5)" />
        <circle cx="40" cy="180" r="3" fill="rgba(155,107,247,0.5)" />
      </svg>
    </div>
  );
}

// ─── HERO ─────────────────────────────────────────────────────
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
        padding: "clamp(100px,15vh,140px) 24px clamp(60px,8vh,100px)",
        overflow: "hidden",
        textAlign: "center",
      }}
    >
      <ParticleField />

      {/* Ambient orbs */}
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
            top: "5%",
            left: "15%",
            width: 500,
            height: 500,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(0,229,160,0.065) 0%, transparent 65%)",
            animation: "orbFloat 10s ease-in-out infinite",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "8%",
            right: "10%",
            width: 600,
            height: 600,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(79,142,247,0.055) 0%, transparent 65%)",
            animation: "orbFloat 13s ease-in-out infinite 3s",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "45%",
            left: "45%",
            width: 350,
            height: 350,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(155,107,247,0.04) 0%, transparent 65%)",
            animation: "orbFloat 8s ease-in-out infinite 1.5s",
          }}
        />
      </div>

      {/* 3D Decorative Elements */}
      <Shield3D
        style={{
          top: "12%",
          right: "clamp(2%, 6vw, 10%)",
          animation: "cubeFloat 9s ease-in-out infinite",
          opacity: 0.8,
        }}
      />
      <OrbitRing
        style={{
          bottom: "15%",
          left: "clamp(1%, 4vw, 8%)",
          animation: "orbFloat 14s ease-in-out infinite 2s",
          opacity: 0.7,
        }}
      />

      {/* Small isocubes */}
      <IsoCube
        size={44}
        color="#00E5A0"
        style={{
          position: "absolute",
          top: "20%",
          left: "clamp(2%, 5vw, 8%)",
          animation: "cubeFloat 10s ease-in-out infinite 1s",
          opacity: 0.5,
        }}
      />
      <IsoCube
        size={28}
        color="#9B6BF7"
        style={{
          position: "absolute",
          bottom: "22%",
          right: "clamp(2%, 5vw, 9%)",
          animation: "cubeFloat 8s ease-in-out infinite 3s",
          opacity: 0.4,
        }}
      />
      <IsoCube
        size={20}
        color="#4F8EF7"
        style={{
          position: "absolute",
          top: "65%",
          left: "clamp(1%, 3vw, 5%)",
          animation: "cubeFloat 12s ease-in-out infinite",
          opacity: 0.35,
        }}
      />

      {/* Content */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          maxWidth: 700,
          width: "100%",
        }}
      >
        {/* Badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px 5px 8px",
            borderRadius: 999,
            border: "1px solid rgba(0,229,160,0.22)",
            background: "rgba(0,229,160,0.05)",
            marginBottom: 28,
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
              letterSpacing: "0.03em",
            }}
          >
            Berjalan di Jaringan Ethereum — Tanpa Server Tengah
          </span>
        </div>

        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(36px, 5.5vw, 64px)",
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
            color: "var(--text-1)",
            animation: "fadeUp 0.65s ease 0.08s both",
            marginBottom: 10,
          }}
        >
          Bayar Tepat Waktu,
          <br />
          <span style={{ color: "var(--green)", fontStyle: "italic" }}>
            Setiap Saat.
          </span>
        </h1>

        {/* Typewriter — nowrap, fixed height */}
        <div
          style={{
            height: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 24,
            animation: "fadeUp 0.65s ease 0.16s both",
            overflow: "hidden",
          }}
        >
          <span
            style={{
              fontSize: "clamp(15px, 2vw, 20px)",
              fontWeight: 400,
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
            fontSize: "clamp(14px, 1.5vw, 16px)",
            lineHeight: 1.7,
            color: "var(--text-2)",
            maxWidth: 520,
            margin: "0 auto 40px",
            animation: "fadeUp 0.65s ease 0.24s both",
          }}
        >
          Escrow berbasis smart contract. Dana terkunci on-chain, milestone
          diverifikasi otomatis, pembayaran cair tanpa perantara.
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
              height: 50,
              padding: "0 28px",
              borderRadius: 12,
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
              e.currentTarget.style.transform = "translateY(-2px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = "1";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <svg
              width="15"
              height="15"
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
              height: 50,
              padding: "0 24px",
              borderRadius: 12,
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

        {/* Trust line */}
        <div
          style={{
            marginTop: 48,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            animation: "fadeUp 0.65s ease 0.4s both",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex" }}>
            {["KA", "RS", "BW", "DP"].map((init, i) => (
              <div
                key={i}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  border: "2px solid var(--ink)",
                  marginLeft: i ? -7 : 0,
                  background: ["#1E3A5F", "#0F4C3A", "#3B1F6A", "#1A3060"][i],
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 9,
                  color: "rgba(255,255,255,0.65)",
                  fontWeight: 600,
                }}
              >
                {init}
              </div>
            ))}
          </div>
          <span style={{ fontSize: 13, color: "var(--text-2)" }}>
            Digunakan oleh{" "}
            <strong style={{ color: "var(--text-1)" }}>ratusan</strong>{" "}
            freelancer Indonesia
          </span>
          <div
            style={{
              display: "flex",
              gap: 12,
              fontSize: 12,
              color: "var(--text-3)",
            }}
          >
            <span>✓ Open source</span>
            <span>✓ Non-custodial</span>
            <span>✓ 0% fee</span>
          </div>
        </div>
      </div>

      {/* Scroll hint */}
      <div
        style={{
          position: "absolute",
          bottom: 28,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 5,
          opacity: 0.3,
        }}
      >
        <div
          style={{
            width: 20,
            height: 32,
            borderRadius: 10,
            border: "1.5px solid var(--text-3)",
            display: "flex",
            justifyContent: "center",
            paddingTop: 5,
          }}
        >
          <div
            style={{
              width: 2.5,
              height: 7,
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

// ─── MARQUEE TICKER ───────────────────────────────────────────
function MarqueeTicker() {
  const items = [
    "Smart Contract Escrow",
    "Zero Platform Fee",
    "Milestone Payment",
    "On-Chain Settlement",
    "Trustless Transactions",
    "Open Source Protocol",
    "Non-Custodial",
    "Dispute Resolution",
  ];
  const row = [...items, ...items];
  return (
    <div
      style={{
        overflow: "hidden",
        borderTop: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
        padding: "13px 0",
        background: "rgba(0,229,160,0.015)",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 44,
          width: "max-content",
          animation: "marqueeTick 28s linear infinite",
        }}
      >
        {row.map((t, i) => (
          <span
            key={i}
            style={{
              whiteSpace: "nowrap",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.08em",
              color: "var(--text-3)",
              textTransform: "uppercase",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <span style={{ color: "var(--green)", fontSize: 7 }}>◆</span>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── FEATURES ─────────────────────────────────────────────────
function FeatureGrid() {
  const features = [
    {
      icon: "🔒",
      color: "var(--green)",
      title: "Escrow Otomatis",
      body: "Dana dikunci oleh smart contract saat kontrak dibuat. Tidak ada pihak — termasuk platform — yang bisa menyentuhnya sebelum kondisi terpenuhi.",
      tag: "Core",
    },
    {
      icon: "⚡",
      color: "var(--blue)",
      title: "Pembayaran Milestone",
      body: "Bagi proyek jadi beberapa tahap. Setiap milestone yang selesai dan disetujui otomatis mencairkan pembayarannya langsung ke wallet freelancer.",
      tag: "Payments",
    },
    {
      icon: "⚖️",
      color: "#9B6BF7",
      title: "Arbitrase On-Chain",
      body: "Sengketa diselesaikan melalui mekanisme terdesentralisasi. Semua keputusan tercatat permanen dan tidak bisa diubah oleh siapapun.",
      tag: "Disputes",
    },
    {
      icon: "🛡",
      color: "#F97316",
      title: "0% Platform Fee",
      body: "Tidak ada potongan komisi. Anda hanya membayar gas fee jaringan Ethereum yang sudah sangat kecil. Bayaran penuh langsung ke tangan Anda.",
      tag: "Pricing",
    },
    {
      icon: "🔍",
      color: "var(--green)",
      title: "Transparan & Auditable",
      body: "Seluruh smart contract bisa diaudit siapapun di Etherscan. Tidak ada logika tersembunyi, tidak ada backdoor, tidak ada privilege admin.",
      tag: "Security",
    },
    {
      icon: "🌐",
      color: "var(--blue)",
      title: "Non-Custodial",
      body: "Anda selalu memegang kendali atas dana Anda. Platform ini tidak pernah menyimpan, memegang, atau memindahkan aset Anda tanpa izin.",
      tag: "Control",
    },
  ];

  return (
    <section
      id="features"
      style={{
        padding: "clamp(60px,10vw,120px) clamp(20px,4vw,48px)",
        maxWidth: 1200,
        margin: "0 auto",
      }}
    >
      <div className="reveal" style={{ maxWidth: 520, marginBottom: 56 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.1em",
            color: "var(--green)",
            textTransform: "uppercase",
            marginBottom: 14,
          }}
        >
          Platform
        </div>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(28px, 4vw, 48px)",
            fontWeight: 700,
            letterSpacing: "-0.02em",
            color: "var(--text-1)",
            lineHeight: 1.1,
            marginBottom: 18,
          }}
        >
          Infrastruktur Pembayaran
          <br />
          yang Tidak Bisa Dimanipulasi
        </h2>
        <p style={{ fontSize: 15, color: "var(--text-2)", lineHeight: 1.7 }}>
          Setiap fitur dirancang dari sudut pandang kepercayaan. Karena dalam
          freelance, satu transaksi yang gagal bisa merusak segalanya.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))",
          gap: 14,
        }}
      >
        {features.map((f, i) => (
          <div
            key={i}
            className="reveal card-hover"
            style={{
              padding: "24px",
              borderRadius: 16,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              position: "relative",
              overflow: "hidden",
              transitionDelay: `${i * 0.05}s`,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -30,
                left: -30,
                width: 100,
                height: 100,
                borderRadius: "50%",
                background: `${f.color}08`,
                pointerEvents: "none",
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: `${f.color}10`,
                  border: `1px solid ${f.color}22`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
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
                  padding: "2px 7px",
                  borderRadius: 4,
                }}
              >
                {f.tag}
              </span>
            </div>
            <h3
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: "var(--text-1)",
                marginBottom: 8,
                letterSpacing: "-0.01em",
              }}
            >
              {f.title}
            </h3>
            <p
              style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.65 }}
            >
              {f.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── VISUAL SECTION (Platform Mockup — sesuai screenshot nyata) ──
function VisualSection() {
  const [activeTab, setActiveTab] = useState(0);
  const tabs = ["Escrow Aktif", "Riwayat", "Sengketa"];

  // Data sesuai tampilan app nyata
  const contracts = [
    {
      id: "0x4F2a...b8C1",
      label: "PT Kreasi Digital",
      amount: "1.8 ETH",
      idr: "90Jt",
      progress: 66,
      ms: [true, true, false],
      status: "Milestone 2/3",
    },
    {
      id: "0x8B1c...3aD9",
      label: "Startup Nusantara",
      amount: "0.75 ETH",
      idr: "37.5Jt",
      progress: 33,
      ms: [true, false, false],
      status: "Milestone 1/3",
    },
    {
      id: "0x2E9f...7bA0",
      label: "Komunitas Dev ID",
      amount: "3.2 ETH",
      idr: "160Jt",
      progress: 100,
      ms: [true, true, true],
      status: "Selesai ✓",
    },
  ];

  return (
    <section
      id="platform"
      style={{
        padding:
          "clamp(40px,6vw,80px) clamp(20px,4vw,48px) clamp(60px,10vw,120px)",
        maxWidth: 1200,
        margin: "0 auto",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0,1fr) minmax(0,1.1fr)",
          gap: "clamp(32px,5vw,80px)",
          alignItems: "center",
        }}
        className="visual-grid"
      >
        {/* Copy */}
        <div className="reveal">
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 14,
            }}
          >
            Dashboard
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(26px, 3vw, 42px)",
              fontWeight: 700,
              letterSpacing: "-0.015em",
              color: "var(--text-1)",
              lineHeight: 1.12,
              marginBottom: 18,
            }}
          >
            Semua Kontrak Anda,
            <br />
            Satu Tempat.
          </h2>
          <p
            style={{
              fontSize: 14,
              color: "var(--text-2)",
              lineHeight: 1.7,
              marginBottom: 28,
            }}
          >
            Pantau setiap kontrak escrow langsung dari dashboard. Lihat status
            milestone, cairkan pembayaran, dan buka workspace proyek — semua
            dalam satu halaman.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              {
                n: "01",
                t: "Deploy kontrak escrow",
                d: "Input alamat wallet freelancer dan jumlah milestone. Smart contract langsung dibuat di blockchain.",
              },
              {
                n: "02",
                t: "Kunci dana",
                d: "Transfer ETH ke dalam escrow. Dana terkunci otomatis — tidak bisa ditarik sepihak.",
              },
              {
                n: "03",
                t: "Cairkan per milestone",
                d: "Tiap milestone selesai, klik approve. Dana langsung masuk ke wallet freelancer, instan.",
              },
            ].map((s, i) => (
              <div
                key={i}
                style={{ display: "flex", gap: 14, alignItems: "flex-start" }}
              >
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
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
                      marginBottom: 3,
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

        {/* App mockup — sesuai screenshot nyata */}
        <div className="reveal" style={{ transitionDelay: "0.12s" }}>
          <div
            style={{
              background: "#0A0F1E",
              borderRadius: 20,
              border: "1px solid rgba(255,255,255,0.1)",
              overflow: "hidden",
              boxShadow:
                "0 32px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,229,160,0.06)",
            }}
          >
            {/* Window chrome */}
            <div
              style={{
                padding: "12px 18px",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: "rgba(255,255,255,0.02)",
              }}
            >
              <div style={{ display: "flex", gap: 5 }}>
                {["#FF5F57", "#FFBD2E", "#28C840"].map((c, i) => (
                  <div
                    key={i}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: c,
                      opacity: 0.75,
                    }}
                  />
                ))}
              </div>
              <div
                style={{ flex: 1, display: "flex", justifyContent: "center" }}
              >
                <div
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    borderRadius: 5,
                    padding: "3px 14px",
                    fontSize: 11,
                    color: "var(--text-3)",
                    fontFamily: "monospace",
                  }}
                >
                  app.escrow3.eth
                </div>
              </div>
            </div>

            {/* App body */}
            <div style={{ display: "grid", gridTemplateColumns: "170px 1fr" }}>
              {/* Sidebar */}
              <div
                style={{
                  borderRight: "1px solid rgba(255,255,255,0.06)",
                  padding: "16px 10px",
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    color: "var(--text-3)",
                    textTransform: "uppercase",
                    paddingLeft: 10,
                    marginBottom: 6,
                  }}
                >
                  Menu
                </div>
                {["Dashboard", "Kontrak Saya", "Deploy Baru", "Pengaturan"].map(
                  (item, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "7px 10px",
                        borderRadius: 7,
                        marginBottom: 1,
                        background:
                          i === 1 ? "rgba(0,229,160,0.09)" : "transparent",
                        color: i === 1 ? "var(--green)" : "var(--text-2)",
                        fontSize: 12,
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      {i === 1 && (
                        <span
                          style={{
                            width: 4,
                            height: 4,
                            borderRadius: "50%",
                            background: "var(--green)",
                            flexShrink: 0,
                          }}
                        />
                      )}
                      {item}
                    </div>
                  ),
                )}
                <div
                  style={{
                    margin: "12px 10px 8px",
                    borderTop: "1px solid rgba(255,255,255,0.06)",
                  }}
                />
                <div
                  style={{
                    padding: "10px",
                    borderRadius: 8,
                    background: "rgba(0,229,160,0.04)",
                    border: "1px solid rgba(0,229,160,0.12)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      color: "var(--text-3)",
                      marginBottom: 3,
                    }}
                  >
                    Total Terkunci
                  </div>
                  <div
                    style={{
                      fontSize: 17,
                      fontWeight: 700,
                      color: "var(--green)",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    5.75 ETH
                  </div>
                  <div
                    style={{
                      fontSize: 9,
                      color: "var(--text-3)",
                      marginTop: 1,
                    }}
                  >
                    ≈ Rp 287,5Jt
                  </div>
                </div>
              </div>

              {/* Main content */}
              <div style={{ padding: 14 }}>
                {/* Tabs */}
                <div style={{ display: "flex", gap: 3, marginBottom: 12 }}>
                  {tabs.map((t, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveTab(i)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: 6,
                        border: "none",
                        fontSize: 11,
                        fontWeight: 500,
                        cursor: "pointer",
                        fontFamily: "var(--font-body)",
                        background:
                          activeTab === i
                            ? "rgba(0,229,160,0.12)"
                            : "transparent",
                        color:
                          activeTab === i ? "var(--green)" : "var(--text-2)",
                        transition: "all 0.2s",
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {/* Contract cards */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 8 }}
                >
                  {contracts.map((c, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "12px 13px",
                        borderRadius: 10,
                        border: "1px solid rgba(255,255,255,0.06)",
                        background: "rgba(255,255,255,0.02)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: 8,
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: 11,
                              fontFamily: "monospace",
                              color: "var(--green)",
                              marginBottom: 1,
                            }}
                          >
                            {c.id}
                          </div>
                          <div style={{ fontSize: 10, color: "var(--text-2)" }}>
                            {c.label}
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: "var(--text-1)",
                            }}
                          >
                            {c.amount}
                          </div>
                          <div
                            style={{
                              fontSize: 9,
                              color:
                                c.progress === 100
                                  ? "var(--green)"
                                  : "var(--text-3)",
                              marginTop: 1,
                            }}
                          >
                            {c.status}
                          </div>
                        </div>
                      </div>
                      {/* Progress bar */}
                      <div
                        style={{
                          height: 2.5,
                          borderRadius: 2,
                          background: "rgba(255,255,255,0.06)",
                          overflow: "hidden",
                          marginBottom: 7,
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${c.progress}%`,
                            background:
                              "linear-gradient(90deg,var(--green),var(--blue))",
                            borderRadius: 2,
                          }}
                        />
                      </div>
                      {/* Milestone pills */}
                      <div style={{ display: "flex", gap: 5 }}>
                        {c.ms.map((done, j) => (
                          <div
                            key={j}
                            style={{
                              height: 18,
                              flex: 1,
                              borderRadius: 4,
                              background: done
                                ? "rgba(0,229,160,0.14)"
                                : "rgba(255,255,255,0.04)",
                              border: `1px solid ${done ? "rgba(0,229,160,0.3)" : "rgba(255,255,255,0.07)"}`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 8,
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
        </div>
      </div>
    </section>
  );
}

// ─── HOW IT WORKS ─────────────────────────────────────────────
function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Connect Wallet",
      desc: "Hubungkan MetaMask. Tidak perlu registrasi, tidak ada KYC, tidak ada server yang menyimpan data Anda.",
      color: "var(--green)",
    },
    {
      n: "02",
      title: "Buat Kontrak Escrow",
      desc: "Masukkan alamat freelancer dan jumlah milestone. Smart contract unik langsung di-deploy di blockchain.",
      color: "var(--blue)",
    },
    {
      n: "03",
      title: "Kunci Dana",
      desc: "Transfer ETH ke dalam escrow. Dana terkunci oleh kode — bukan oleh kepercayaan pada satu pihak.",
      color: "#9B6BF7",
    },
    {
      n: "04",
      title: "Milestone Cair Otomatis",
      desc: "Tiap milestone disetujui, dana langsung masuk ke wallet freelancer. Tidak perlu invoice, tidak perlu menunggu.",
      color: "#F97316",
    },
  ];
  return (
    <section
      id="howitworks"
      style={{
        padding: "clamp(40px,8vw,100px) clamp(20px,4vw,48px)",
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div
          className="reveal"
          style={{ textAlign: "center", marginBottom: 56 }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 14,
            }}
          >
            Cara Kerja
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(26px, 3.5vw, 44px)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "var(--text-1)",
              lineHeight: 1.1,
            }}
          >
            Empat Langkah. Selesai.
          </h2>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
            gap: "clamp(16px,3vw,28px)",
            position: "relative",
          }}
        >
          {steps.map((s, i) => (
            <div
              key={i}
              className="reveal"
              style={{ transitionDelay: `${i * 0.08}s` }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${s.color}12`,
                  border: `1px solid ${s.color}28`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: 800,
                  color: s.color,
                  marginBottom: 16,
                  letterSpacing: "0.02em",
                }}
              >
                {s.n}
              </div>
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--text-1)",
                  marginBottom: 8,
                }}
              >
                {s.title}
              </h3>
              <p
                style={{
                  fontSize: 13,
                  color: "var(--text-2)",
                  lineHeight: 1.6,
                }}
              >
                {s.desc}
              </p>
            </div>
          ))}
        </div>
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
      body: "Pertama kali klien bayar full tanpa drama. Kontraknya transparan, dana aman sejak awal. Ini yang seharusnya ada dari dulu.",
      init: "RA",
      color: "#1E3A5F",
    },
    {
      name: "Bima Wicaksono",
      role: "Fullstack Dev · Yogyakarta",
      body: "Pernah kena ghosting klien 3 kali. Sejak pakai Escrow3, milestone terbayar tepat waktu. Tidak ada lagi kerja dulu, bayar belakangan.",
      init: "BW",
      color: "#0F4C3A",
    },
    {
      name: "Dita Permata",
      role: "Project Manager · Surabaya",
      body: "Manage beberapa freelancer jadi jauh lebih rapi. Satu dashboard, semua kontrak kelihatan. Gas fee-nya kecil, hemat dibanding platform lain.",
      init: "DP",
      color: "#3B1F6A",
    },
  ];
  return (
    <section
      id="testimonials"
      style={{
        padding: "clamp(60px,10vw,120px) clamp(20px,4vw,48px)",
        maxWidth: 1200,
        margin: "0 auto",
      }}
    >
      <div
        className="reveal"
        style={{
          marginBottom: 48,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 20,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 14,
            }}
          >
            Testimoni
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(26px, 3vw, 42px)",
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
        <p style={{ fontSize: 13, color: "var(--text-2)", maxWidth: 260 }}>
          Digunakan oleh freelancer dan klien dari berbagai kota di Indonesia.
        </p>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))",
          gap: 16,
        }}
      >
        {cards.map((c, i) => (
          <div
            key={i}
            className="reveal card-hover"
            style={{
              padding: "24px",
              borderRadius: 16,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
              transitionDelay: `${i * 0.05}s`,
            }}
          >
            <div style={{ display: "flex", gap: 2 }}>
              {Array.from({ length: 5 }).map((_, j) => (
                <span key={j} style={{ color: "#F59E0B", fontSize: 12 }}>
                  ★
                </span>
              ))}
            </div>
            <p
              style={{
                fontSize: 13.5,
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
                gap: 10,
                borderTop: "1px solid var(--border)",
                paddingTop: 16,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: c.color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 10,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.7)",
                  flexShrink: 0,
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
                  style={{ fontSize: 11, color: "var(--text-3)", marginTop: 1 }}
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
      style={{
        padding:
          "clamp(40px,6vw,80px) clamp(20px,4vw,48px) clamp(60px,10vw,120px)",
        maxWidth: 1200,
        margin: "0 auto",
      }}
    >
      <div
        className="reveal"
        style={{
          borderRadius: 24,
          border: "1px solid rgba(0,229,160,0.16)",
          background:
            "linear-gradient(135deg, rgba(0,229,160,0.04), rgba(79,142,247,0.04) 50%, rgba(155,107,247,0.04))",
          padding: "clamp(40px,6vw,72px) clamp(24px,5vw,56px)",
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%,-50%)",
            width: 500,
            height: 250,
            borderRadius: "50%",
            background:
              "radial-gradient(ellipse, rgba(0,229,160,0.05) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: "var(--green)",
              textTransform: "uppercase",
              marginBottom: 16,
            }}
          >
            Mulai Gratis
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 4.5vw, 56px)",
              fontWeight: 700,
              letterSpacing: "-0.025em",
              color: "var(--text-1)",
              lineHeight: 1.08,
              marginBottom: 16,
            }}
          >
            Transaksi Pertama Anda
            <br />
            Dimulai Hari Ini
          </h2>
          <p
            style={{
              fontSize: 15,
              color: "var(--text-2)",
              maxWidth: 440,
              margin: "0 auto 36px",
              lineHeight: 1.7,
            }}
          >
            Connect wallet, deploy kontrak escrow pertama Anda, dan rasakan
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
                height: 52,
                padding: "0 32px",
                borderRadius: 12,
                background: "var(--green)",
                color: "#0A0F1E",
                fontWeight: 700,
                fontSize: 15,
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
              href="#features"
              style={{
                height: 52,
                padding: "0 24px",
                borderRadius: 12,
                border: "1px solid var(--border-hi)",
                background: "transparent",
                color: "var(--text-2)",
                fontSize: 14,
                fontWeight: 500,
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                fontFamily: "var(--font-body)",
              }}
            >
              Pelajari Lebih Lanjut →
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
      style={{
        borderTop: "1px solid var(--border)",
        padding: "clamp(28px,4vw,44px) clamp(20px,4vw,48px)",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: "linear-gradient(135deg,var(--green),var(--blue))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0A0F1E"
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
              fontSize: 14,
              color: "var(--text-1)",
            }}
          >
            Escrow3
          </span>
        </div>
        <div
          style={{ display: "flex", gap: 24, fontSize: 12, flexWrap: "wrap" }}
        >
          {["Smart Contract", "Docs", "GitHub", "Audit Report"].map((l, i) => (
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
        <div style={{ fontSize: 11, color: "var(--text-3)" }}>
          © 2025 Escrow3 · Built on Ethereum
        </div>
      </div>
    </footer>
  );
}

// ─── UTILS ────────────────────────────────────────────────────
const ETH_RATE = 50000000; // 1 ETH = Rp 50.000.000 (demo statis)
const idrToEth = (idr) =>
  idr ? (parseFloat(idr) / ETH_RATE).toFixed(4) : "0.0000";
const ethToIdr = (eth) =>
  eth ? Math.round(parseFloat(eth) * ETH_RATE).toLocaleString("id-ID") : "0";

// ─── STATUS BADGE ─────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    open: {
      label: "Open",
      bg: "rgba(155,107,247,0.12)",
      color: "#9B6BF7",
      dot: "#9B6BF7",
    },
    hired: {
      label: "Berjalan",
      bg: "rgba(79,142,247,0.12)",
      color: "#4F8EF7",
      dot: "#4F8EF7",
    },
    completed: {
      label: "Selesai",
      bg: "rgba(0,229,160,0.12)",
      color: "#00E5A0",
      dot: "#00E5A0",
    },
  };
  const s = map[status] || map.open;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "4px 10px",
        borderRadius: 999,
        background: s.bg,
        color: s.color,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.04em",
        textTransform: "uppercase",
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          background: s.dot,
          flexShrink: 0,
        }}
      />
      {s.label}
    </span>
  );
}

// ─── POST JOB MODAL ───────────────────────────────────────────
function PostJobModal({
  onClose,
  onSubmit,
  isLoading,
  jobTitle,
  setJobTitle,
  jobDesc,
  setJobDesc,
  jobBudget,
  setJobBudget,
  jobMilestones,
  setJobMilestones,
}) {
  const ethEq = idrToEth(jobBudget);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(6,13,26,0.85)",
          backdropFilter: "blur(12px)",
        }}
        onClick={onClose}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 600,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#0D1526",
          borderRadius: 24,
          border: "1px solid rgba(255,255,255,0.1)",
          boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "28px 32px 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 26,
                fontWeight: 700,
                color: "var(--text-1)",
                marginBottom: 6,
              }}
            >
              Pasang Lowongan Baru
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-2)" }}>
              Dana akan dikonversi ke ETH dan dikunci dalam Escrow Smart
              Contract.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              width: 32,
              height: 32,
              color: "var(--text-2)",
              cursor: "pointer",
              fontSize: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          style={{
            padding: "24px 32px 32px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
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
              Judul Pekerjaan
            </label>
            <input
              type="text"
              placeholder="Misal: Desain UI Mobile App E-Commerce..."
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              disabled={isLoading}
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
              Deskripsi Detail Tugas
            </label>
            <textarea
              placeholder="Jelaskan ruang lingkup kerja, deliverable, dan ekspektasi Anda..."
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              disabled={isLoading}
              style={{
                width: "100%",
                height: 120,
                padding: "12px 16px",
                background: "rgba(13,21,38,0.9)",
                border: "1px solid var(--border-hi)",
                borderRadius: 8,
                color: "var(--text-1)",
                outline: "none",
                fontSize: 14,
                resize: "none",
                fontFamily: "var(--font-body)",
                transition: "border-color 0.2s",
              }}
              required
            />
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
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
                Anggaran (Rupiah)
              </label>
              <div style={{ position: "relative" }}>
                <span
                  style={{
                    position: "absolute",
                    left: 14,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--text-3)",
                    fontSize: 13,
                    fontWeight: 600,
                    pointerEvents: "none",
                  }}
                >
                  Rp
                </span>
                <input
                  type="number"
                  placeholder="5.000.000"
                  value={jobBudget}
                  onChange={(e) => setJobBudget(e.target.value)}
                  disabled={isLoading}
                  style={{ paddingLeft: 40 }}
                  required
                />
              </div>
              {jobBudget && (
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--green)",
                    marginTop: 6,
                    fontWeight: 500,
                  }}
                >
                  ≈ {ethEq} ETH{" "}
                  <span style={{ color: "var(--text-3)" }}>
                    · Kurs Rp50Jt/ETH
                  </span>
                </div>
              )}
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
                Total Milestone
              </label>
              <input
                type="number"
                min="1"
                placeholder="Contoh: 3"
                value={jobMilestones}
                onChange={(e) => setJobMilestones(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
          </div>

          {/* Preview box */}
          {jobBudget && jobMilestones && (
            <div
              style={{
                padding: "14px 18px",
                borderRadius: 10,
                background: "rgba(0,229,160,0.04)",
                border: "1px solid rgba(0,229,160,0.15)",
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 12,
              }}
            >
              {[
                {
                  label: "Total Anggaran",
                  value: `Rp ${parseFloat(jobBudget).toLocaleString("id-ID")}`,
                },
                {
                  label: "Per Milestone",
                  value: `Rp ${Math.round(parseFloat(jobBudget) / parseInt(jobMilestones)).toLocaleString("id-ID")}`,
                },
                { label: "Setara Kripto", value: `${ethEq} ETH` },
              ].map((item, i) => (
                <div key={i} style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text-3)",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginBottom: 4,
                    }}
                  >
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--green)",
                    }}
                  >
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginTop: 4,
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                height: 48,
                borderRadius: 10,
                background: "transparent",
                border: "1px solid var(--border-hi)",
                color: "var(--text-2)",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "var(--font-body)",
              }}
            >
              Batalkan
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                height: 48,
                borderRadius: 10,
                background: "var(--green)",
                color: "#0A0F1E",
                fontSize: 14,
                fontWeight: 700,
                border: "none",
                cursor: isLoading ? "not-allowed" : "pointer",
                fontFamily: "var(--font-body)",
                opacity: isLoading ? 0.6 : 1,
              }}
            >
              {isLoading ? "Memproses..." : "Tayangkan Lowongan →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── PROPOSAL MODAL ───────────────────────────────────────────
function ProposalModal({
  job,
  onClose,
  onSubmit,
  isLoading,
  bidAmount,
  setBidAmount,
  coverLetter,
  setCoverLetter,
}) {
  const clientBudgetIdr = parseFloat(job.budget_eth) * ETH_RATE;
  const bidEth = idrToEth(bidAmount);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(6,13,26,0.85)",
          backdropFilter: "blur(12px)",
        }}
        onClick={onClose}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 560,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#0D1526",
          borderRadius: 24,
          border: "1px solid rgba(155,107,247,0.25)",
          boxShadow:
            "0 40px 80px rgba(0,0,0,0.6), 0 0 60px rgba(155,107,247,0.06)",
        }}
      >
        <div
          style={{
            padding: "28px 32px 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 24,
                fontWeight: 700,
                color: "var(--text-1)",
                marginBottom: 6,
              }}
            >
              Ajukan Proposal
            </h2>
            <p
              style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.5 }}
            >
              Melamar:{" "}
              <strong style={{ color: "var(--purple)" }}>{job.title}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              width: 32,
              height: 32,
              color: "var(--text-2)",
              cursor: "pointer",
              fontSize: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Job budget reference */}
        <div
          style={{
            margin: "16px 32px 0",
            padding: "12px 16px",
            borderRadius: 10,
            background: "rgba(155,107,247,0.06)",
            border: "1px solid rgba(155,107,247,0.15)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 12, color: "var(--text-2)" }}>
            Anggaran klien
          </span>
          <div style={{ textAlign: "right" }}>
            <span
              style={{ fontSize: 15, fontWeight: 700, color: "var(--purple)" }}
            >
              Rp {clientBudgetIdr.toLocaleString("id-ID")}
            </span>
            <span
              style={{ fontSize: 11, color: "var(--text-3)", marginLeft: 6 }}
            >
              ({job.budget_eth} ETH)
            </span>
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          style={{
            padding: "20px 32px 32px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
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
              Harga Penawaran Anda (Rupiah)
            </label>
            <div style={{ position: "relative" }}>
              <span
                style={{
                  position: "absolute",
                  left: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-3)",
                  fontSize: 13,
                  fontWeight: 600,
                  pointerEvents: "none",
                }}
              >
                Rp
              </span>
              <input
                type="number"
                placeholder={`Maks. ${clientBudgetIdr.toLocaleString("id-ID")}`}
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                required
                style={{ paddingLeft: 40 }}
              />
            </div>
            {bidAmount && (
              <div
                style={{
                  fontSize: 11,
                  color: "var(--purple)",
                  marginTop: 6,
                  fontWeight: 500,
                }}
              >
                ≈ {bidEth} ETH{" "}
                <span style={{ color: "var(--text-3)" }}>
                  · Kurs Rp50Jt/ETH
                </span>
              </div>
            )}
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
              Surat Lamaran
            </label>
            <textarea
              placeholder="Jelaskan pengalaman relevan, pendekatan kerja, dan mengapa Anda kandidat terbaik..."
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              style={{
                width: "100%",
                height: 140,
                padding: "12px 16px",
                background: "rgba(13,21,38,0.9)",
                border: "1px solid var(--border-hi)",
                borderRadius: 8,
                color: "var(--text-1)",
                outline: "none",
                fontSize: 14,
                resize: "none",
                fontFamily: "var(--font-body)",
              }}
              required
            />
          </div>

          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                height: 48,
                borderRadius: 10,
                background: "transparent",
                border: "1px solid var(--border-hi)",
                color: "var(--text-2)",
                fontSize: 14,
                cursor: "pointer",
                fontFamily: "var(--font-body)",
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                height: 48,
                borderRadius: 10,
                background: "var(--purple)",
                color: "white",
                fontSize: 14,
                fontWeight: 700,
                border: "none",
                cursor: isLoading ? "not-allowed" : "pointer",
                fontFamily: "var(--font-body)",
                opacity: isLoading ? 0.6 : 1,
              }}
            >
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
      style={{
        borderRadius: 18,
        border: isMyJob
          ? "1px solid rgba(0,229,160,0.2)"
          : "1px solid var(--border)",
        background: "var(--surface)",
        overflow: "hidden",
        transition: "border-color 0.25s, box-shadow 0.25s",
      }}
      onMouseEnter={(e) => {
        if (!isMyJob)
          e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)";
        e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.25)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = isMyJob
          ? "rgba(0,229,160,0.2)"
          : "var(--border)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ padding: "24px 28px" }}>
        {/* Top row */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 16,
            marginBottom: 14,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 10,
                flexWrap: "wrap",
              }}
            >
              <StatusBadge status={job.status} />
              {isMyJob && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: 999,
                    background: "rgba(0,229,160,0.08)",
                    color: "var(--green)",
                    border: "1px solid rgba(0,229,160,0.2)",
                  }}
                >
                  Lowongan Anda
                </span>
              )}
            </div>
            <h3
              style={{
                fontSize: 18,
                fontWeight: 600,
                color: "var(--text-1)",
                letterSpacing: "-0.01em",
                lineHeight: 1.3,
                marginBottom: 4,
              }}
            >
              {job.title}
            </h3>
            <p style={{ fontSize: 12, color: "var(--text-3)" }}>
              Klien:{" "}
              <span style={{ color: "var(--text-2)" }}>
                {job.profiles?.display_name || "Anonim"}
              </span>
              <span style={{ margin: "0 8px", opacity: 0.4 }}>·</span>
              {job.total_milestones} milestone
            </p>
          </div>
          {/* Budget */}
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "var(--green)",
                fontFamily: "var(--font-display)",
                lineHeight: 1,
              }}
            >
              Rp{" "}
              {parseFloat(idrBudget.replace(/\./g, ""))?.toLocaleString(
                "id-ID",
              ) || idrBudget}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
              {job.budget_eth} ETH
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
              Rp{" "}
              {Math.round(
                (parseFloat(job.budget_eth) * ETH_RATE) / job.total_milestones,
              ).toLocaleString("id-ID")}{" "}
              / milestone
            </div>
          </div>
        </div>

        {/* Description */}
        <p
          style={{
            fontSize: 14,
            color: "var(--text-2)",
            lineHeight: 1.65,
            marginBottom: 16,
            display: "-webkit-box",
            WebkitLineClamp: expanded ? "none" : 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {job.description}
        </p>
        {job.description?.length > 120 && (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            style={{
              fontSize: 12,
              color: "var(--blue)",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              marginBottom: 16,
              fontFamily: "var(--font-body)",
            }}
          >
            {expanded ? "Tampilkan lebih sedikit ↑" : "Baca selengkapnya ↓"}
          </button>
        )}

        {/* Escrow link */}
        {job.escrow_contract_address && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.02)",
              border: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: "var(--text-3)",
                fontFamily: "monospace",
              }}
            >
              ⛓ {job.escrow_contract_address.slice(0, 16)}...
            </span>
            <a
              href={`/project/${job.escrow_contract_address}`}
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "var(--blue)",
                textDecoration: "none",
              }}
            >
              Buka Workspace →
            </a>
          </div>
        )}

        {/* Actions */}
        {job.status === "open" && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
            {isMyJob ? (
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#8B9DC0"
                    strokeWidth="2"
                  >
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--text-2)",
                    }}
                  >
                    Proposal Masuk{" "}
                    <span
                      style={{
                        background: "rgba(0,229,160,0.1)",
                        color: "var(--green)",
                        padding: "1px 7px",
                        borderRadius: 999,
                        fontSize: 11,
                        marginLeft: 4,
                      }}
                    >
                      {job.proposals?.length || 0}
                    </span>
                  </span>
                </div>
                {job.proposals?.length === 0 && (
                  <p
                    style={{
                      fontSize: 13,
                      color: "var(--text-3)",
                      textAlign: "center",
                      padding: "16px 0",
                    }}
                  >
                    Belum ada pelamar. Lowongan Anda masih tayang.
                  </p>
                )}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  {job.proposals?.map((prop) => (
                    <div
                      key={prop.id}
                      style={{
                        background: "rgba(255,255,255,0.02)",
                        border: "1px solid var(--border)",
                        padding: "14px 16px",
                        borderRadius: 10,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--text-1)",
                            marginBottom: 4,
                          }}
                        >
                          @{prop.profiles?.display_name || "Freelancer"}
                        </p>
                        <p
                          style={{
                            fontSize: 12,
                            color: "var(--text-2)",
                            fontStyle: "italic",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          &ldquo;{prop.cover_letter}&rdquo;
                        </p>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div
                          style={{
                            fontSize: 14,
                            fontWeight: 700,
                            color: "var(--purple)",
                            marginBottom: 4,
                          }}
                        >
                          Rp{" "}
                          {Math.round(
                            prop.bid_amount_eth * ETH_RATE,
                          ).toLocaleString("id-ID")}
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            color: "var(--text-3)",
                            marginBottom: 8,
                          }}
                        >
                          {prop.bid_amount_eth} ETH
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onHireFreelancer(
                              job.id,
                              prop.freelancer_address,
                              job.total_milestones,
                            )
                          }
                          disabled={isLoading}
                          style={{
                            padding: "5px 14px",
                            borderRadius: 6,
                            background: "var(--green)",
                            color: "#0A0F1E",
                            border: "none",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            fontFamily: "var(--font-body)",
                          }}
                        >
                          Pekerjakan →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => onApply(job)}
                  style={{
                    padding: "10px 22px",
                    borderRadius: 10,
                    background: "rgba(155,107,247,0.08)",
                    border: "1px solid rgba(155,107,247,0.25)",
                    color: "var(--purple)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "var(--font-body)",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(155,107,247,0.15)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background =
                      "rgba(155,107,247,0.08)")
                  }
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
  account,
  profile,
  jobs,
  isLoading,
  jobTitle,
  jobDesc,
  jobBudget,
  jobMilestones,
  setJobTitle,
  setJobDesc,
  setJobBudget,
  setJobMilestones,
  onPostJob,
  onDisconnect,
  activeBidJob,
  setActiveBidJob,
  coverLetter,
  setCoverLetter,
  bidAmount,
  setBidAmount,
  onPostProposal,
  onHireFreelancer,
}) {
  const [marketFilter, setMarketFilter] = useState("all");
  const [showPostModal, setShowPostModal] = useState(false);

  const handlePostJobWrapped = async (e) => {
    await onPostJob(e);
    setShowPostModal(false);
  };

  const filteredJobs = jobs.filter(
    (j) => marketFilter === "all" || j.status === marketFilter,
  );
  const counts = {
    all: jobs.length,
    open: jobs.filter((j) => j.status === "open").length,
    hired: jobs.filter((j) => j.status === "hired").length,
    completed: jobs.filter((j) => j.status === "completed").length,
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--ink)",
        color: "var(--text-1)",
        fontFamily: "var(--font-body)",
      }}
    >
      {/* ── HEADER */}
      <header
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "0 40px",
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(10,15,30,0.9)",
          backdropFilter: "blur(16px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: "linear-gradient(135deg, var(--green), var(--blue))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0A0F1E"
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
              fontSize: 16,
              color: "var(--text-1)",
            }}
          >
            Escrow3
          </span>
          <span style={{ fontSize: 12, color: "var(--text-3)", marginLeft: 2 }}>
            / Marketplace
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 13, color: "var(--text-2)" }}>
            Halo,{" "}
            <strong style={{ color: "var(--text-1)" }}>
              {profile?.display_name}
            </strong>
          </span>
          <div style={{ height: 20, width: 1, background: "var(--border)" }} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 999,
              background: "rgba(0,229,160,0.07)",
              border: "1px solid rgba(0,229,160,0.18)",
              fontSize: 12,
              fontFamily: "monospace",
              color: "var(--green)",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "var(--green)",
                animation: "pulseRing 2s infinite",
              }}
            />
            {account.slice(0, 6)}...{account.slice(-4)}
          </div>
          <button
            onClick={() => setShowPostModal(true)}
            style={{
              height: 36,
              padding: "0 18px",
              borderRadius: 10,
              background: "var(--green)",
              color: "#0A0F1E",
              fontWeight: 700,
              fontSize: 13,
              border: "none",
              cursor: "pointer",
              fontFamily: "var(--font-body)",
              display: "flex",
              alignItems: "center",
              gap: 6,
              transition: "opacity 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.85")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Pasang Lowongan
          </button>
          <button
            onClick={onDisconnect}
            style={{
              fontSize: 12,
              color: "var(--text-3)",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontFamily: "var(--font-body)",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.target.style.color = "#F87171")}
            onMouseLeave={(e) => (e.target.style.color = "var(--text-3)")}
          >
            Keluar
          </button>
        </div>
      </header>

      {/* ── HERO STATS BAR */}
      <div
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          padding: "20px 40px",
        }}
      >
        <div
          style={{
            maxWidth: 1400,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 26,
                fontWeight: 700,
                color: "var(--text-1)",
                letterSpacing: "-0.01em",
                marginBottom: 4,
              }}
            >
              Papan Lowongan Kerja
            </h1>
            <p style={{ fontSize: 13, color: "var(--text-2)" }}>
              Semua transaksi diamankan oleh Smart Contract Escrow3 · Pembayaran
              dijamin
            </p>
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            {[
              { label: "Total Lowongan", value: jobs.length },
              { label: "Open For Bid", value: counts.open },
              { label: "Proyek Berjalan", value: counts.hired },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 700,
                    color: "var(--text-1)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {s.value}
                </div>
                <div
                  style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── FILTER TABS */}
      <div
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "0 40px",
          background: "rgba(255,255,255,0.01)",
        }}
      >
        <div
          style={{ maxWidth: 1400, margin: "0 auto", display: "flex", gap: 0 }}
        >
          {[
            { id: "all", label: "Semua Lowongan" },
            { id: "open", label: "Open For Bid" },
            { id: "hired", label: "Berjalan" },
            { id: "completed", label: "Selesai" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMarketFilter(tab.id)}
              style={{
                padding: "14px 20px",
                border: "none",
                background: "transparent",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "var(--font-body)",
                color:
                  marketFilter === tab.id ? "var(--text-1)" : "var(--text-3)",
                borderBottom:
                  marketFilter === tab.id
                    ? "2px solid var(--green)"
                    : "2px solid transparent",
                transition: "color 0.2s",
                whiteSpace: "nowrap",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {tab.label}
              <span
                style={{
                  fontSize: 10,
                  padding: "1px 7px",
                  borderRadius: 999,
                  background:
                    marketFilter === tab.id
                      ? "rgba(0,229,160,0.12)"
                      : "rgba(255,255,255,0.05)",
                  color:
                    marketFilter === tab.id ? "var(--green)" : "var(--text-3)",
                }}
              >
                {counts[tab.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── JOB BOARD (FULL WIDTH) */}
      <div
        style={{ maxWidth: 1400, margin: "0 auto", padding: "32px 40px 80px" }}
      >
        {filteredJobs.length === 0 ? (
          <div
            style={{
              border: "1px dashed var(--border-hi)",
              borderRadius: 18,
              padding: "64px 32px",
              textAlign: "center",
              color: "var(--text-3)",
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.4 }}>
              ◈
            </div>
            <p
              style={{
                fontSize: 16,
                fontWeight: 500,
                color: "var(--text-2)",
                marginBottom: 8,
              }}
            >
              Belum ada lowongan di kategori ini
            </p>
            <p style={{ fontSize: 13 }}>
              {marketFilter === "open"
                ? "Jadilah yang pertama memasang lowongan."
                : "Coba kategori lain."}
            </p>
            {marketFilter !== "all" && (
              <button
                onClick={() => setShowPostModal(true)}
                style={{
                  marginTop: 20,
                  padding: "10px 24px",
                  borderRadius: 10,
                  background: "var(--green)",
                  color: "#0A0F1E",
                  border: "none",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  fontFamily: "var(--font-body)",
                }}
              >
                + Pasang Lowongan Baru
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(480px, 1fr))",
              gap: 20,
            }}
          >
            {filteredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                account={account}
                isLoading={isLoading}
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
          jobTitle={jobTitle}
          setJobTitle={setJobTitle}
          jobDesc={jobDesc}
          setJobDesc={setJobDesc}
          jobBudget={jobBudget}
          setJobBudget={setJobBudget}
          jobMilestones={jobMilestones}
          setJobMilestones={setJobMilestones}
        />
      )}
      {activeBidJob && (
        <ProposalModal
          job={activeBidJob}
          onClose={() => setActiveBidJob(null)}
          onSubmit={onPostProposal}
          isLoading={isLoading}
          bidAmount={bidAmount}
          setBidAmount={setBidAmount}
          coverLetter={coverLetter}
          setCoverLetter={setCoverLetter}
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
        <HowItWorks />
        <Testimonials />
        <FinalCTA onConnect={connectWallet} />
        <Footer />
      </div>
    </>
  );
}
