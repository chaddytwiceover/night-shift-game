import { useGameStore } from '../state/useGameStore';

/**
 * Toggleable (P key) real-time performance & spatial diagnostics HUD.
 * Reports actual live measurements directly from performance.now() and renderer.info.
 */
export function PerfOverlay() {
  const showPerfHud = useGameStore((s) => s.settings.showPerfHud);
  const touchControls = useGameStore((s) => s.settings.touchControls);
  const perf = useGameStore((s) => s.perf);
  const player = useGameStore((s) => s.player);

  if (!showPerfHud) return null;

  const stance = player.isCrouching
    ? 'Crouching'
    : player.isSprinting
      ? 'Sprinting'
      : 'Standing';

  return (
    <div
      className={`pointer-events-none fixed right-4 z-20 w-56 border border-white/12 bg-[#0D1115]/90 p-3 font-mono text-[11px] text-[#CFD5DC] tabular-nums sm:right-6 sm:w-64 sm:p-3.5 ${
        touchControls ? 'top-16' : 'top-5'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 text-[#D99B38]">
        <span>Live Measurements</span>
        <span>{perf.isSoftwareGl ? 'Software GL' : 'Hardware GL'}</span>
      </div>

      <dl className="mt-2 space-y-1">
        <div className="flex justify-between">
          <dt className="text-[#8F99A3]">Frame Rate</dt>
          <dd className="text-[#ECEEF0]">
            {perf.fps} FPS ({perf.frameTimeMs.toFixed(1)} ms)
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#8F99A3]">Draw Calls</dt>
          <dd>{perf.drawCalls}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#8F99A3]">Triangles</dt>
          <dd>{perf.triangles.toLocaleString()}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#8F99A3]">Geo / Tex</dt>
          <dd>
            {perf.geometries} / {perf.textures}
          </dd>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-1">
          <dt className="text-[#8F99A3]">Position</dt>
          <dd>
            {player.position[0].toFixed(1)}, {player.position[1].toFixed(1)},{' '}
            {player.position[2].toFixed(1)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#8F99A3]">Stance / Floor</dt>
          <dd>
            {stance} · {player.currentSurface}
          </dd>
        </div>
      </dl>
    </div>
  );
}
