import type { TruckType } from "@/core/domain/truck";

interface TruckArtProps {
  readonly type: string | null;
  readonly className?: string;
  /** Turns the wheels and rolls the road markings. */
  readonly moving?: boolean;
}

const LINE = "rgb(225 224 204 / 0.55)";

const TRAILERS: Readonly<Record<TruckType, React.ReactNode>> = {
  Frigorifique: (
    <>
      <rect x="14" y="22" width="238" height="82" rx="4" fill="#e1e0cc" />
      <path d="M14 34h238M14 92h238" stroke="#b9b8a4" />
      <rect x="236" y="30" width="22" height="34" rx="3" fill="#8f8e7e" />
      <path d="M241 38h12M241 45h12M241 52h12" stroke="#1b1b18" strokeWidth="2" />
      <path d="M124 48v30M111 55.500l26 15M137 55.500l-26 15" stroke="#5f86ab" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  Bâché: (
    <>
      <path d="M14 28q119-12 238 0v76H14z" fill="#b8743a" />
      {[45, 76, 107, 138, 169, 200, 231].map((x) => (
        <path key={x} d={`M${x} 24v80`} stroke="#8a5122" strokeWidth="2" />
      ))}
      <path d="M14 94h238" stroke="#e1e0cc" strokeDasharray="3 9" strokeWidth="2" />
    </>
  ),
  Plateau: (
    <>
      <path d="M14 96h238v8H14zM246 52h6v52h-6z" fill="#8f8e7e" />
      <rect x="32" y="62" width="62" height="34" fill="#a9a897" />
      <rect x="98" y="62" width="62" height="34" fill="#c4c3ae" />
      <rect x="66" y="28" width="62" height="34" fill="#dddcc8" />
      <path d="M172 96a17 17 0 1 1 34 0a17 17 0 1 1 34 0" fill="none" stroke="#c4c3ae" strokeWidth="9" transform="translate(-1 -22)" />
    </>
  ),
  Citerne: (
    <>
      <rect x="14" y="30" width="240" height="68" rx="34" fill="#c4c3ae" />
      <path d="M32 46q102-10 204 0" stroke="#f4f3e4" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M74 30v68M134 30v68M194 30v68" stroke="#8f8e7e" strokeWidth="2" />
      <path d="M122 22h24v8h-24zM30 98h208v6H30z" fill="#8f8e7e" />
    </>
  ),
};

function Wheel({ x, moving }: Readonly<{ x: number; moving: boolean }>) {
  return (
    <g transform={`translate(${x} 120)`}>
      <circle r="14" fill="#151513" stroke={LINE} strokeWidth="2" />
      <g className={moving ? "animate-wheel" : undefined}>
        <circle r="6" fill="#8f8e7e" />
        <path d="M-6 0h12M0-6v12" stroke="#151513" strokeWidth="2" />
      </g>
    </g>
  );
}

export function TruckArt({ type, className, moving = false }: TruckArtProps) {
  const trailer = TRAILERS[type as TruckType] ?? TRAILERS["Bâché"];
  return (
    <svg viewBox="0 0 360 150" role="img" aria-label={`Camion ${type ?? ""}`.trim()} className={className}>
      <path d="M14 104h318v7H14z" fill="#3a3a34" />
      {trailer}
      <path d="M266 104V44q0-6 6-6h38q8 0 12 8l14 28q4 7 4 15v15z" fill="#e1e0cc" />
      <path d="M299 47h11q4 0 6 4l11 24h-28z" fill="#262622" />
      <path d="M272 38q14-13 34 0" fill="#c4c3ae" />
      <path d="M280 80h12" stroke="#8f8e7e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="336" cy="93" r="5" fill="#f2a541" />
      {[46, 80, 114, 254, 316].map((x) => (
        <Wheel key={x} x={x} moving={moving} />
      ))}
      <g className={moving ? "animate-road" : undefined}>
        <path d="M-48 143h480" stroke={LINE} strokeWidth="2" strokeDasharray="28 20" />
      </g>
    </svg>
  );
}
