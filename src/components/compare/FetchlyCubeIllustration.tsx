import React from 'react';

interface FetchlyCubeIllustrationProps {
  className?: string;
  size?: number;
}

export const FetchlyCubeIllustration: React.FC<FetchlyCubeIllustrationProps> = ({
  className = '',
  size = 110,
}) => {
  // Pinned hinge points on the box top-right back rim:
  // Hinge Corner 1 (Back Center): (85, 38)
  // Hinge Corner 2 (Right Corner): (130, 64)
  //
  // Open State (Lid upright at ~75°):
  const lidOpenPath =
    'M 85 38 L 130 64 L 131 16 Q 131 11 126 9 L 88 -13 Q 84 -15 81 -11 L 85 38 Z';
  const lidInnerOpenPath =
    'M 89 36 L 126 57 L 126 18 Q 126 14 122 13 L 90 -6 Q 87 -8 86 -5 Z';

  // Partially Closed State (Lid smoothly lowered towards the box rim):
  const lidClosedPath =
    'M 85 38 L 130 64 L 99 71 Q 96 73 92 71 L 52 48 Q 48 46 48 42 L 85 38 Z';
  const lidInnerClosedPath =
    'M 87 39 L 123 60 L 97 65 Q 94 67 91 65 L 56 46 Q 53 44 53 41 Z';

  return (
    <div
      className={`inline-block select-none group transition-transform duration-300 ease-out hover:-translate-y-1.5 ${className}`}
      title="Fetchly Engine"
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <defs>
          {/* Subtle gradient for inner cavity */}
          <linearGradient id="fetchly-box-inner" x1="85" y1="45" x2="85" y2="95" gradientUnits="userSpaceOnUse">
            <stop stopColor="currentColor" stopOpacity="0.04" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.14" />
          </linearGradient>

          {/* Bevel gradient for lid underside */}
          <linearGradient id="fetchly-lid-bevel" x1="100" y1="10" x2="100" y2="50" gradientUnits="userSpaceOnUse">
            <stop stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* ================= OPEN / CLOSING ANIMATED LID ================= */}
        {/* The hinge corners (85, 38) and (130, 64) NEVER move, creating a flawless 3D hinge */}
        <g className="cursor-pointer">
          {/* Outer Lid Face */}
          <path
            d={lidOpenPath}
            fill="var(--surface, #FFFFFF)"
            stroke="var(--illus-stroke, currentColor)"
            strokeWidth="1.35"
            strokeLinejoin="round"
          >
            <animate
              attributeName="d"
              values={`${lidOpenPath}; ${lidClosedPath}; ${lidClosedPath}; ${lidOpenPath}`}
              keyTimes="0; 0.42; 0.58; 1"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
              calcMode="spline"
              dur="3.4s"
              repeatCount="indefinite"
            />
          </path>

          {/* Inner Lid Bevel / Rim */}
          <path
            d={lidInnerOpenPath}
            fill="url(#fetchly-lid-bevel)"
            stroke="var(--illus-stroke, currentColor)"
            strokeWidth="0.8"
            strokeOpacity="0.45"
            strokeLinejoin="round"
          >
            <animate
              attributeName="d"
              values={`${lidInnerOpenPath}; ${lidInnerClosedPath}; ${lidInnerClosedPath}; ${lidInnerOpenPath}`}
              keyTimes="0; 0.42; 0.58; 1"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
              calcMode="spline"
              dur="3.4s"
              repeatCount="indefinite"
            />
          </path>
        </g>

        {/* ================= BOX BODY ================= */}
        {/* Outer Box Body (Left, Right, Bottom) with Rounded Base */}
        <path
          d="M 40 64
             L 40 112
             Q 40 116 43 118
             L 83 141
             Q 85 142 87 141
             L 127 118
             Q 130 116 130 112
             L 130 64"
          fill="var(--surface, #FFFFFF)"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Center Vertical Corner Edge */}
        <path
          d="M 85 90 L 85 141"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.35"
          strokeLinecap="round"
        />

        {/* Top Rim Outer Perimeter */}
        <path
          d="M 40 64
             Q 40 62 42 63
             L 84 89
             Q 85 90 86 89
             L 128 63
             Q 130 62 129 64
             L 86 38
             Q 85 37 84 38
             Z"
          fill="var(--surface, #FFFFFF)"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* Inner Opening / Hollow Cavity */}
        <path
          d="M 48 64
             L 85 83
             L 122 64
             L 85 45
             Z"
          fill="url(#fetchly-box-inner)"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1"
          strokeOpacity="0.6"
          strokeLinejoin="round"
        />

        {/* Cavity Interior Floor Corner Lines */}
        <path
          d="M 85 83 L 85 96 M 48 64 L 62 76 M 122 64 L 108 76"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="0.8"
          strokeOpacity="0.35"
          strokeLinecap="round"
        />

        {/* ================= EMBOSSED FRONT-LEFT BADGE ================= */}
        {/* Embossed Plate Outer Frame on Left Isometric Face */}
        <path
          d="M 49 78
             Q 47 77 47 79
             L 47 108
             Q 47 110 49 111
             L 77 126
             Q 79 127 79 125
             L 79 96
             Q 79 94 77 93
             Z"
          fill="var(--surface, #FFFFFF)"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="0.95"
          strokeOpacity="0.75"
          strokeLinejoin="round"
        />

        {/* Embossed Plate Inner Shadow Line */}
        <path
          d="M 49 80 L 77 94 L 77 123"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="0.5"
          strokeOpacity="0.35"
          fill="none"
        />

        {/* ================= FETCHLY "F" EMBOSSED MONOGRAM (CENTERED) ================= */}
        {/* Left vertical pillar */}
        <path
          d="M 54 86.5
             L 58 88.8
             L 58 115
             L 54 112.7
             Z"
          fill="none"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Top horizontal arm following isometric slope */}
        <path
          d="M 58 88.8
             L 71 95.8
             L 71 99.4
             L 58 92.5
             Z"
          fill="none"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Top serif flag drop */}
        <path
          d="M 71 95.8 L 71 100.8"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Middle horizontal arm */}
        <path
          d="M 58 98.2
             L 67 103
             L 67 106.1
             L 58 101.3
             Z"
          fill="none"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Base serif foot */}
        <path
          d="M 52 111.6 L 60 116.2"
          stroke="var(--illus-stroke, currentColor)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Signature Fetchly Brand Accent Dot */}
        <circle
          cx="71"
          cy="108"
          r="1.9"
          fill="var(--accent, #FC4628)"
          className="transition-transform duration-300 group-hover:scale-125"
        />
      </svg>
    </div>
  );
};

export default FetchlyCubeIllustration;
