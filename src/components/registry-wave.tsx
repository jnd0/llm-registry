// Each row is a dotted Bézier curve on the same folded surface.
export function RegistryWave() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 720 200"
      preserveAspectRatio="none"
      className="pointer-events-none absolute right-0 top-0 h-full w-[56%] text-primary select-none"
      style={{ maskImage: "linear-gradient(90deg,transparent,#000 32%,#000 78%,transparent)" }}
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeDasharray=".01 6">
        {Array.from({ length: 46 }, (_, index) => {
          const t = index / 45;
          return (
            <path
              key={index}
              opacity={0.2 + 0.66 * t}
              strokeWidth={1.25 + 1.12 * t}
              d={`M0 ${80 + t * 60} C160 ${-68 + t * 278}, 202 ${230 - t * 100}, 365 ${130 - t * 65} S545 ${-74 + 344 * t}, 720 ${120 - t * 86}`}
            />
          );
        })}
      </g>
    </svg>
  );
}
