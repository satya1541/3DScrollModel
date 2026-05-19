import { useRef, useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CHARACTERS } from "./data";

const GRAIN_SVG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E`;

const n = CHARACTERS.length;
// Render 3 copies so we can silently teleport to the middle copy at boundaries
const ITEMS = [...CHARACTERS, ...CHARACTERS, ...CHARACTERS];

export default function DiscoverPage() {
  const [, goBack] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(0);
  const [vh, setVh] = useState(window.innerHeight);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolled, setHasScrolled] = useState(false);
  const teleportTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isProgrammatic = useRef(false);
  const initialized = useRef(false);

  // Resize handler
  useEffect(() => {
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Initialize to middle copy so we can scroll in both directions
  useEffect(() => {
    const el = containerRef.current;
    if (el && vh > 0 && !initialized.current) {
      el.scrollTop = n * vh;
      initialized.current = true;
      setScrollY(n * vh);
    }
  }, [vh]);

  // Scroll listener + teleport logic
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      const s = el.scrollTop;
      setScrollY(s);
      setHasScrolled(true);

      // Map raw scroll index to real 0-(n-1) character index
      const rawIdx = Math.round(s / vh);
      const realIdx = ((rawIdx % n) + n) % n;
      setActiveIndex(realIdx);

      // After scroll settles, silently teleport to middle copy if needed
      if (!isProgrammatic.current) {
        if (teleportTimer.current) clearTimeout(teleportTimer.current);
        teleportTimer.current = setTimeout(() => {
          const top = el.scrollTop;
          const idx = Math.round(top / vh);
          if (idx < n) {
            isProgrammatic.current = true;
            el.scrollTop = top + n * vh;
            requestAnimationFrame(() => { isProgrammatic.current = false; });
          } else if (idx >= 2 * n) {
            isProgrammatic.current = true;
            el.scrollTop = top - n * vh;
            requestAnimationFrame(() => { isProgrammatic.current = false; });
          }
        }, 80);
      }
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [vh]);

  // Programmatic scroll to a real index (always targets middle copy)
  const scrollTo = useCallback((realIdx: number) => {
    const el = containerRef.current;
    if (!el) return;
    isProgrammatic.current = true;
    el.scrollTo({ top: (n + realIdx) * vh, behavior: "smooth" });
    setTimeout(() => { isProgrammatic.current = false; }, 900);
  }, [vh]);

  // Next / prev with wrap
  const goNext = useCallback(() => scrollTo((activeIndex + 1) % n), [activeIndex, scrollTo]);
  const goPrev = useCallback(() => scrollTo((activeIndex - 1 + n) % n), [activeIndex, scrollTo]);

  // Preload
  useEffect(() => {
    CHARACTERS.forEach((c) => { const img = new Image(); img.src = c.src; });
  }, []);

  const char = CHARACTERS[activeIndex];

  return (
    <div style={{ position: "relative", width: "100%", height: "100vh", overflow: "hidden" }}>

      {/* Background color layer */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: char.bg,
          transition: "background-color 550ms cubic-bezier(0.4,0,0.2,1)",
          zIndex: 0,
        }}
      />

      {/* Grain overlay */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 1,
          backgroundImage: `url("${GRAIN_SVG}")`,
          backgroundSize: "200px 200px",
          backgroundRepeat: "repeat",
          opacity: 0.35,
        }}
      />

      {/* Scroll container — 3× height for infinite illusion */}
      <div
        ref={containerRef}
        style={{
          position: "absolute",
          inset: 0,
          overflowY: "scroll",
          scrollSnapType: "y mandatory",
          zIndex: 2,
        }}
      >
        {ITEMS.map((c, j) => {
          const sectionTop = j * vh;
          const rawOffset = scrollY - sectionTop;
          const clamped = Math.max(-vh, Math.min(vh, rawOffset));
          const charParallax = clamped * 0.28;
          const textParallax = clamped * -0.18;
          const indexParallax = clamped * 0.12;
          const proximity = Math.abs(scrollY - sectionTop) / vh;
          const fadeIn = Math.max(0, 1 - proximity * 1.4);
          // Real index for this slot
          const realI = j % n;

          return (
            <div
              key={j}
              style={{
                height: "100vh",
                scrollSnapAlign: "start",
                position: "relative",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {/* Ghost number */}
              <div
                style={{
                  position: "absolute",
                  right: "-0.05em",
                  top: "50%",
                  transform: `translateY(calc(-50% + ${indexParallax}px))`,
                  fontFamily: "'Anton', sans-serif",
                  fontSize: "clamp(180px, 38vw, 500px)",
                  fontWeight: 900,
                  color: "white",
                  opacity: 0.1,
                  lineHeight: 1,
                  userSelect: "none",
                  pointerEvents: "none",
                  zIndex: 1,
                }}
              >
                {String(realI + 1).padStart(2, "0")}
              </div>

              {/* Character image */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: "50%",
                  transform: `translateX(-50%) translateY(${charParallax}px)`,
                  height: "92%",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  zIndex: 2,
                  pointerEvents: "none",
                  opacity: fadeIn,
                }}
              >
                <img
                  src={c.src}
                  alt={c.name}
                  draggable={false}
                  style={{
                    height: "100%",
                    maxWidth: "90vw",
                    objectFit: "contain",
                    objectPosition: "bottom center",
                  }}
                />
              </div>

              {/* Text */}
              <div
                style={{
                  position: "absolute",
                  bottom: "5rem",
                  left: "clamp(1.5rem, 5vw, 5rem)",
                  zIndex: 3,
                  transform: `translateY(${textParallax}px)`,
                  opacity: fadeIn,
                  maxWidth: "340px",
                }}
              >
                <div
                  style={{
                    display: "inline-block",
                    fontSize: "0.65rem",
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 700,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "white",
                    opacity: 0.7,
                    background: "rgba(0,0,0,0.25)",
                    borderRadius: "999px",
                    padding: "0.25rem 0.75rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  {c.tag}
                </div>

                <h2
                  style={{
                    fontFamily: "'Anton', sans-serif",
                    fontSize: "clamp(2.5rem, 7vw, 5.5rem)",
                    fontWeight: 400,
                    color: "white",
                    margin: "0 0 0.2rem",
                    lineHeight: 1,
                    letterSpacing: "-0.02em",
                    textTransform: "uppercase",
                  }}
                >
                  {c.name}
                </h2>

                <p
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: "clamp(0.75rem, 1.5vw, 1rem)",
                    fontWeight: 500,
                    color: "white",
                    opacity: 0.65,
                    margin: 0,
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                  }}
                >
                  {c.style}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Fixed UI ── */}

      {/* Header */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "1.5rem clamp(1.5rem, 4vw, 3rem)",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, transparent 100%)",
        }}
      >
        <button
          onClick={() => goBack("/")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            background: "none",
            border: "none",
            color: "white",
            cursor: "pointer",
            fontSize: "0.72rem",
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            opacity: 0.75,
            transition: "opacity 200ms",
            padding: 0,
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.75")}
        >
          <ArrowLeft size={14} strokeWidth={2.5} />
          Back
        </button>

        <span
          style={{
            fontFamily: "'Anton', sans-serif",
            fontSize: "0.9rem",
            letterSpacing: "0.2em",
            color: "white",
            textTransform: "uppercase",
          }}
        >
          3DHUB
        </span>

        <span
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: "0.72rem",
            fontWeight: 600,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "white",
            opacity: 0.5,
          }}
        >
          {activeIndex + 1} / {n}
        </span>
      </div>

      {/* Dot nav */}
      <div
        style={{
          position: "fixed",
          right: "clamp(1.5rem, 3vw, 2.5rem)",
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 50,
          display: "flex",
          flexDirection: "column",
          gap: "0.6rem",
        }}
      >
        {CHARACTERS.map((_, i) => (
          <button
            key={i}
            onClick={() => scrollTo(i)}
            style={{
              width: activeIndex === i ? "8px" : "5px",
              height: activeIndex === i ? "8px" : "5px",
              borderRadius: "50%",
              background: "white",
              opacity: activeIndex === i ? 1 : 0.35,
              border: "none",
              padding: 0,
              cursor: "pointer",
              transition: "all 300ms cubic-bezier(0.4,0,0.2,1)",
            }}
          />
        ))}
      </div>

      {/* Prev / Next arrows — always enabled, wrap around */}
      <div
        style={{
          position: "fixed",
          bottom: "2.5rem",
          right: "clamp(1.5rem, 4vw, 3rem)",
          zIndex: 50,
          display: "flex",
          gap: "0.75rem",
        }}
      >
        {[
          { icon: <ArrowLeft size={18} strokeWidth={2} />, action: goPrev },
          { icon: <ArrowRight size={18} strokeWidth={2} />, action: goNext },
        ].map(({ icon, action }, k) => (
          <button
            key={k}
            onClick={action}
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              background: "rgba(255,255,255,0.15)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              opacity: 0.9,
              transition: "opacity 200ms, background 200ms",
              backdropFilter: "blur(6px)",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.28)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.15)"; }}
          >
            {icon}
          </button>
        ))}
      </div>

      {/* Scroll hint */}
      {!hasScrolled && (
        <div
          style={{
            position: "fixed",
            bottom: "2.5rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.4rem",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "0.65rem",
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "white",
              opacity: 0.6,
            }}
          >
            Scroll
          </span>
          <div
            style={{
              width: "1px",
              height: "32px",
              background: "white",
              opacity: 0.4,
              animation: "pulse 1.5s ease-in-out infinite",
            }}
          />
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.2; transform: scaleY(0.8); }
          50% { opacity: 0.7; transform: scaleY(1); }
        }
        ::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
