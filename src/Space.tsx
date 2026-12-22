import React from "react";
import { random } from "./engine.ts";
const rng = random(359);
function mountain(layer: number) {
  const points = Array.from({ length: 111 }, (_, i) => {
    const x = i * 10 - 50,
      y =
        170 +
        layer * 31 -
        (Math.abs(500 - x) / 500) ** 1.9 * (95 - layer * 6) -
        rng() * 23 +
        Math.cos(i * 0.48 + layer * 2) * 14 +
        Math.sin(i * 1.45) * 6;
    return x + "," + Math.round(y);
  });
  return (
    <polygon
      key={layer}
      fill={["#5140a0", "#2b2666", "#171940", "#0c1029"][layer]}
      points={"-50,320 " + points.join(" ") + " 1050,320"}
    />
  );
}
const stars = Array.from({ length: 320 }, (_, i) => {
  const x = rng() * 100,
    y = rng() * 100,
    w = i % 18 ? 1 + rng() * 1.7 : 5 + rng() * 7;
  return (
    <i
      key={i}
      className={w > 4 ? "spark" : ""}
      style={{
        left: x + "%",
        top: y + "%",
        width: w,
        height: w,
        opacity: 0.22 + rng() * 0.7,
        animationDelay: -rng() * 4 + "s",
      }}
    />
  );
});
export const Space = React.memo(function Space() {
  return (
    <div className="space" aria-hidden="true">
      <div className="stars">{stars}</div>
      <svg className="planet" viewBox="0 0 320 180">
        <defs>
          <radialGradient id="rock" cx="68%" cy="8%" r="89%">
            <stop stopColor="#e4c6ff" />
            <stop offset=".19" stopColor="#b698ff" />
            <stop offset=".46" stopColor="#7054db" />
            <stop offset=".75" stopColor="#36237a" />
            <stop offset="1" stopColor="#181839" />
          </radialGradient>
          <linearGradient id="ring">
            <stop stopColor="#5d54cf" />
            <stop offset=".5" stopColor="#cbbaff" />
            <stop offset="1" stopColor="#6350be" />
          </linearGradient>
          <clipPath id="planetClip">
            <circle r="65" />
          </clipPath>
        </defs>
        <g transform="translate(160 90) rotate(-21)">
          <ellipse
            rx="143"
            ry="21"
            fill="none"
            stroke="url(#ring)"
            strokeWidth="6"
          />
          <circle r="65" fill="url(#rock)" />
          <g
            clipPath="url(#planetClip)"
            fill="none"
            stroke="#ded4ff"
            opacity=".14"
          >
            {[-55, -42, -36, -21, -9, 12, 28, 36].map((y, i) => (
              <path
                key={y}
                d={`M-70 ${y} q70 30 140 0`}
                strokeWidth={[3, 8, 1, 6][i % 4]}
              />
            ))}
          </g>
          {[143, 154, 114].map((x, i) => (
            <path
              key={x}
              d={`M-${x} 0a${x} ${x * 0.147} 0 0 0 ${x * 2} 0`}
              fill="none"
              stroke="url(#ring)"
              strokeWidth={[6, 1, 2][i]}
            />
          ))}
        </g>
      </svg>
      <div className="moon" />
      <div className="comet" />
      <div className="comet second" />
      <svg
        className="terrain"
        viewBox="0 0 1000 320"
        preserveAspectRatio="none"
      >
        {[0, 1, 2, 3].map(mountain)}
      </svg>
    </div>
  );
});
export function Bot() {
  return (
    <svg className="bot" aria-hidden="true" viewBox="0 0 180 154">
      <defs>
        <linearGradient id="suit" x2=".25" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".52" stopColor="#d9d5ff" />
          <stop offset=".85" stopColor="#9684ed" />
          <stop offset="1" stopColor="#5140a1" />
        </linearGradient>
        <radialGradient id="mask" cx=".36" cy=".12" r=".9">
          <stop stopColor="#493d87" />
          <stop offset=".5" stopColor="#181738" />
          <stop offset="1" stopColor="#060b21" />
        </radialGradient>
        <filter id="light">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <g transform="rotate(-9 90 74)">
        <g fill="url(#suit)" stroke="#40337b" strokeWidth="2">
          <path d="M66 113q-21 13-9 24 11 9 23-12m20-8q3 29 18 20t-3-28" />
          <path d="M56 97q-22-1-29 17t33-2M123 91q20-3 21-19c1-13 11-14 12-6q8-4 7 7 0 25-32 37" />
          <path d="M54 85Q54 132 83 132T121 90Z" />
          <rect x="28" y="49" width="124" height="35" rx="13" />
          <path d="M90 29V12" stroke="#dbd3ff" strokeWidth="4" />
          <circle cx="90" cy="10" r="6" fill="#c2ff69" stroke="none" />
          <rect x="36" y="22" width="108" height="83" rx="39" />
          <rect
            x="44"
            y="34"
            width="91"
            height="60"
            rx="29"
            fill="url(#mask)"
            stroke="#8874d5"
            strokeWidth="3"
          />
        </g>
        <path
          d="M55 55Q64 38 88 41"
          fill="none"
          stroke="white"
          strokeWidth="4"
          opacity=".22"
          strokeLinecap="round"
        />
        {[true, false].map((glow) => (
          <g
            key={String(glow)}
            filter={glow ? "url(#light)" : undefined}
            fill="#baff67"
          >
            <rect x="67" y="55" width="10" height="21" rx="5" />
            <rect x="104" y="55" width="10" height="21" rx="5" />
            <path
              d="M84 74q6 7 12 0"
              stroke="#baff67"
              strokeLinecap="round"
              fill="none"
              strokeWidth="3"
            />
          </g>
        ))}
        <rect x="75" y="108" width="26" height="13" rx="6" fill="#393369" />
        <circle cx="83" cy="114" r="3" fill="#bcff65" />
        <circle cx="93" cy="114" r="3" fill="#b89cff" />
      </g>
      <path
        fill="#d4c7ff"
        d="M21 23l3 10 9 3-9 2-3 10-3-10-9-2 9-3zm129 81 2 7 7 2-7 2-2 8-2-8-7-2 7-2z"
      />
      <path fill="#baff66" d="M145 15l2 7 7 2-7 2-2 8-2-8-7-2 7-2z" />
    </svg>
  );
}
