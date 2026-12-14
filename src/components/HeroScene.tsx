export function HeroScene() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <svg
        viewBox="0 0 1600 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.14 0.045 262)" />
            <stop offset="58%" stopColor="oklch(0.2 0.05 260)" />
            <stop offset="100%" stopColor="oklch(0.15 0.04 262)" />
          </linearGradient>
          <linearGradient id="horizonGlow" x1="0.7" y1="0" x2="0.7" y2="1">
            <stop offset="0%" stopColor="oklch(0.78 0.08 80)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="oklch(0.78 0.08 80)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="platinumBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#cfd6e2" />
            <stop offset="50%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#b8c2d1" />
          </linearGradient>
          <linearGradient id="headlightBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.2 0.05 250)" />
            <stop offset="100%" stopColor="oklch(0.13 0.04 260)" />
          </linearGradient>
        </defs>

        {/* Sky & Subtle Horizon Glow */}
        <rect width="1600" height="760" fill="url(#skyGrad)" />
        <ellipse cx="1120" cy="430" rx="520" ry="180" fill="url(#horizonGlow)" />

        {/* Distant Flat Skyline Silhouette */}
        <g fill="oklch(0.22 0.04 260)" opacity="0.6">
          <rect x="460" y="385" width="38" height="55" />
          <rect x="505" y="365" width="28" height="75" />
          <rect x="542" y="395" width="44" height="45" />
          <rect x="610" y="375" width="32" height="65" />
          <rect x="652" y="390" width="50" height="50" />
          <rect x="740" y="380" width="36" height="60" />
        </g>

        {/* Ground / Logistics Apron */}
        <rect x="0" y="440" width="1600" height="320" fill="oklch(0.16 0.035 262)" />

        {/* ==================== FAR LEFT: SEAPORT OFFLOADING (FLAT EDITORIAL) ==================== */}
        <g id="seaport-offloading">
          {/* Harbor Water */}
          <rect x="0" y="545" width="440" height="215" fill="url(#waterGrad)" />
          <g stroke="oklch(0.65 0.04 240)" strokeOpacity="0.22" strokeWidth="2">
            <line x1="20" y1="580" x2="140" y2="580" />
            <line x1="180" y1="605" x2="310" y2="605" />
            <line x="40" y1="640" x2="210" y2="640" />
            <line x1="240" y1="675" x2="390" y2="675" />
          </g>

          {/* Quay / Pier Wall */}
          <rect x="260" y="510" width="210" height="45" fill="oklch(0.24 0.03 260)" />
          <rect x="260" y="505" width="210" height="6" fill="oklch(0.78 0.08 80)" opacity="0.55" />

          {/* Docked Container Vessel (Flat Profile) */}
          <path d="M 15 545 L 250 545 L 265 510 L 35 510 Z" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <rect x="35" y="510" width="230" height="7" fill="oklch(0.78 0.08 80)" opacity="0.7" />
          {/* Ship Bridge Superstructure */}
          <rect x="36" y="458" width="44" height="52" fill="#cbd5e1" />
          <rect x="42" y="468" width="32" height="10" fill="#1e293b" />
          <rect x="52" y="442" width="10" height="16" fill="#94a3b8" />
          {/* Ship Stacked Containers */}
          <rect x="92" y="486" width="48" height="24" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <rect x="142" y="486" width="48" height="24" fill="#1e3a5f" stroke="#64748b" strokeWidth="1.5" />
          <rect x="192" y="486" width="48" height="24" fill="#475569" stroke="#64748b" strokeWidth="1.5" />
          <rect x="115" y="462" width="48" height="24" fill="oklch(0.72 0.08 80)" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="165" y="462" width="48" height="24" fill="#334155" stroke="#64748b" strokeWidth="1.5" />

          {/* Dockside Stacked Containers */}
          <rect x="305" y="481" width="54" height="24" fill="#1e3a5f" stroke="#64748b" strokeWidth="1.5" />
          <rect x="362" y="481" width="54" height="24" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <rect x="330" y="457" width="54" height="24" fill="#475569" stroke="#64748b" strokeWidth="1.5" />

          {/* Port Gantry Crane */}
          <g stroke="#94a3b8" strokeWidth="4" fill="none">
            <line x1="285" y1="505" x2="295" y2="330" />
            <line x1="355" y1="505" x2="345" y2="330" />
            <line x1="295" y1="330" x2="345" y2="330" />
            {/* Horizontal Boom extending over vessel */}
            <line x1="120" y1="345" x2="395" y2="345" strokeWidth="5" stroke="#cbd5e1" />
            <line x1="295" y1="330" x2="175" y2="345" strokeWidth="2.5" />
            <line x1="345" y1="330" x2="390" y2="345" strokeWidth="2.5" />
          </g>
          {/* Animated Offloading Trolley + Hoist + Container */}
          <g className="hero-crane-trolley">
            <rect x="210" y="340" width="32" height="12" rx="2" fill="oklch(0.78 0.08 80)" />
            <g className="hero-crane-hoist">
              <line x1="218" y1="352" x2="218" y2="412" stroke="#cbd5e1" strokeWidth="2" />
              <line x1="234" y1="352" x2="234" y2="412" stroke="#cbd5e1" strokeWidth="2" />
              <rect x="200" y="412" width="52" height="24" fill="oklch(0.78 0.08 80)" stroke="#0f172a" strokeWidth="2" />
            </g>
          </g>
        </g>

        {/* ==================== HIGHWAY CORRIDOR (FLAT / CLEAN PERSPECTIVE) ==================== */}
        <g id="highway">
          <polygon points="910,440 1230,440 1560,760 660,760" fill="oklch(0.19 0.03 260)" />
          {/* Road shoulders */}
          <line x1="910" y1="440" x2="660" y2="760" stroke="oklch(0.78 0.08 80)" strokeWidth="3" strokeOpacity="0.45" />
          <line x1="1230" y1="440" x2="1560" y2="760" stroke="oklch(0.78 0.08 80)" strokeWidth="3" strokeOpacity="0.45" />
          {/* Scrolling Center Lane Dashes */}
          <line
            x1="1070"
            y1="445"
            x2="1110"
            y2="760"
            stroke="#e2e8f0"
            strokeWidth="5"
            strokeDasharray="34 26"
            strokeOpacity="0.55"
            className="hero-road-dashes"
          />
        </g>

        {/* ==================== BIG TRUCK DRIVING TOWARDS VIEWER (SLOW MOTION + ROLLING WHEELS) ==================== */}
        <g className="hero-truck-pace">
          {/* Headlight Ground Cones */}
          <polygon points="992,612 910,760 1040,760" fill="url(#headlightBeam)" />
          <polygon points="1188,612 1140,760 1270,760" fill="url(#headlightBeam)" />

          {/* Ground Shadow */}
          <ellipse cx="1095" cy="672" rx="165" ry="22" fill="#020617" opacity="0.65" />

          {/* Rear Trailer Body (Offset slightly left/back for clean flat profile) */}
          <g>
            <rect x="895" y="425" width="215" height="170" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="2.5" />
            <rect x="895" y="445" width="215" height="8" fill="oklch(0.78 0.08 80)" />
            {/* Company Emblem on Trailer */}
            <g transform="translate(920, 472)">
              <rect width="34" height="34" rx="4" fill="#0f172a" stroke="oklch(0.78 0.08 80)" strokeWidth="1.5" />
              <path d="M 8 25 L 17 9 L 26 25 Z" fill="oklch(0.78 0.08 80)" />
              <path d="M 13 25 L 17 17 L 21 25 Z" fill="#0f172a" />
            </g>
          </g>

          {/* Trailer Rear Rolling Wheels (Left side) */}
          {[932, 976].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 626)`}>
              <g className="hero-wheel">
                <circle r="24" fill="#0f172a" stroke="#475569" strokeWidth="3" />
                <circle r="13" fill="#94a3b8" />
                <circle r="5" fill="#1e293b" />
                <line x1="-11" y1="0" x2="11" y2="0" stroke="#1e293b" strokeWidth="2.5" />
                <line x1="0" y1="-11" x2="0" y2="11" stroke="#1e293b" strokeWidth="2.5" />
                <line x1="-8" y1="-8" x2="8" y2="8" stroke="#1e293b" strokeWidth="2" />
                <line x1="-8" y1="8" x2="8" y2="-8" stroke="#1e293b" strokeWidth="2" />
              </g>
            </g>
          ))}

          {/* Cab & Front Steer Rolling Wheels */}
          <g className="hero-truck-cab">
            {/* Front Steer & Drive Wheels (with visible spinning rims) */}
            {[1024, 1188].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 646)`}>
                <g className="hero-wheel">
                  <circle r="27" fill="#090d16" stroke="#64748b" strokeWidth="3.5" />
                  <circle r="15" fill="#cbd5e1" />
                  <circle r="6" fill="#0f172a" />
                  <line x1="-13" y1="0" x2="13" y2="0" stroke="#0f172a" strokeWidth="3" />
                  <line x1="0" y1="-13" x2="0" y2="13" stroke="#0f172a" strokeWidth="3" />
                  <line x1="-9" y1="-9" x2="9" y2="9" stroke="#0f172a" strokeWidth="2.2" />
                  <line x1="-9" y1="9" x2="9" y2="-9" stroke="#0f172a" strokeWidth="2.2" />
                </g>
              </g>
            ))}

            {/* Side Mirrors */}
            <rect x="974" y="492" width="12" height="36" rx="3" fill="#475569" />
            <rect x="1226" y="492" width="12" height="36" rx="3" fill="#475569" />

            {/* Heavy-Duty Tractor Cab (Clean Front-Facing Flat Vector) */}
            <rect x="992" y="454" width="228" height="178" rx="14" fill="url(#platinumBody)" stroke="#64748b" strokeWidth="2.5" />
            {/* Roof Fairing & Amber Clearance Lights */}
            <path d="M 1012 454 L 1030 434 L 1182 434 L 1200 454 Z" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            {[1052, 1084, 1106, 1128, 1160].map((lx) => (
              <circle key={lx} cx={lx} cy="444" r="3" fill="#fbbf24" />
            ))}

            {/* Windshield */}
            <rect x="1008" y="472" width="196" height="58" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            <polygon points="1018,478 1068,478 1044,524 1018,524" fill="#38bdf8" opacity="0.14" />

            {/* Platinum Grille */}
            <rect x="1044" y="544" width="124" height="58" rx="5" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            {[554, 565, 576, 587].map((gy) => (
              <line key={gy} x1="1054" y1={gy} x2="1158" y2={gy} stroke="#cbd5e1" strokeWidth="2.5" />
            ))}
            {/* Company Crest on Grille */}
            <g transform="translate(1096, 558)">
              <rect width="20" height="20" rx="3" fill="oklch(0.24 0.06 262)" />
              <path d="M 4 15 L 10 5 L 16 15 Z" fill="oklch(0.78 0.08 80)" />
            </g>

            {/* Headlights */}
            <rect x="1002" y="586" width="30" height="14" rx="3" fill="#fef08a" />
            <rect x="1180" y="586" width="30" height="14" rx="3" fill="#fef08a" />

            {/* Lower Chrome/Platinum Bumper */}
            <rect x="986" y="614" width="240" height="20" rx="4" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
            <rect x="1084" y="618" width="44" height="12" rx="2" fill="oklch(0.78 0.08 80)" />
          </g>
        </g>

        {/* ==================== CARGO PLANE RIGHT ABOVE TRUCK (SAME PACE + COMPANY LOGO) ==================== */}
        <g className="hero-plane-pace">
          {/* Subtle Air Stream / Contrails */}
          <line x1="760" y1="210" x2="900" y2="210" stroke="#e2e8f0" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="16 10" />
          <line x1="790" y1="262" x2="930" y2="262" stroke="#e2e8f0" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="16 10" />

          {/* Vertical Tailfin with Company Emblem */}
          <path d="M 910 218 L 866 138 L 916 138 L 958 218 Z" fill="oklch(0.24 0.06 262)" stroke="oklch(0.78 0.08 80)" strokeWidth="2" />
          <g transform="translate(891, 160)">
            <path d="M 4 22 L 15 4 L 26 22 Z" fill="oklch(0.78 0.08 80)" />
            <path d="M 10 22 L 15 13 L 20 22 Z" fill="oklch(0.24 0.06 262)" />
          </g>

          {/* Far Wing */}
          <polygon points="1030,218 980,174 1020,174 1085,218" fill="#94a3b8" />

          {/* Main Fuselage (Clean Flat Profile) */}
          <path
            d="M 890 232 Q 895 212 940 212 L 1185 212 Q 1245 212 1265 236 Q 1245 256 1185 256 L 940 256 Q 895 256 890 232 Z"
            fill="url(#platinumBody)"
            stroke="#64748b"
            strokeWidth="2"
          />

          {/* Gold & Navy Livery Stripe */}
          <rect x="920" y="238" width="318" height="4" fill="oklch(0.78 0.08 80)" />
          <rect x="925" y="242" width="305" height="3" fill="oklch(0.24 0.06 262)" />

          {/* Company Logo + Wordmark on Fuselage */}
          <g transform="translate(965, 217)">
            <rect width="16" height="16" rx="2" fill="oklch(0.24 0.06 262)" />
            <path d="M 3 13 L 8 4 L 13 13 Z" fill="oklch(0.78 0.08 80)" />
            <text
              x="22"
              y="12"
              fill="#0f172a"
              fontSize="11"
              fontWeight="700"
              letterSpacing="1.6"
              fontFamily="system-ui, sans-serif"
            >
              CHARTERED PLATINUM CARGO
            </text>
          </g>

          {/* Cockpit Windows */}
          <path d="M 1222 220 L 1246 226 L 1242 234 L 1220 232 Z" fill="#0f172a" />

          {/* Near Wing & Turbine Engine */}
          <polygon points="1015,244 935,296 995,296 1095,244" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          <rect x="1032" y="256" width="44" height="18" rx="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="1074" cy="265" r="7" fill="#0f172a" stroke="oklch(0.78 0.08 80)" strokeWidth="1.5" />

          {/* Navigation Lights */}
          <circle cx="1264" cy="236" r="3" fill="#fde047" />
          <circle cx="965" cy="296" r="3" fill="#34d399" />
        </g>
      </svg>
    </div>
  );
}
