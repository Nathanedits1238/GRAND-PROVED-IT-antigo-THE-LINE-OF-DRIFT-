import React, { useMemo, useState } from 'react';
import { X, Compass, MapPin, Navigation } from 'lucide-react';
import {
  GameTelemetry,
  getMapBlocks,
  getAtlasZones,
  CITY_WORLD_LIMIT
} from '../game/threeEngine';
import { ACCESSIBLE_LOCATIONS } from '../data/gameData';
import { GameLanguage } from '../types/game';
import { getInventoryLabel, t } from '../i18n/translations';

interface PhysicalMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: GameTelemetry;
  language: GameLanguage;
}

export const PhysicalMapModal: React.FC<PhysicalMapModalProps> = ({
  isOpen,
  onClose,
  telemetry,
  language
}) => {
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null);

  const mapSpan = CITY_WORLD_LIMIT * 2;
  const toMapCoord = (val: number) => ((val + CITY_WORLD_LIMIT) / mapSpan) * 100;
  const toPaperX = (wx: number) => 100 - toMapCoord(wx);
  const toPaperY = (wz: number) => 100 - toMapCoord(wz);

  const atlasZones = useMemo(() => getAtlasZones(), []);
  const blocks = useMemo(() => getMapBlocks(telemetry.mapId), [telemetry.mapId]);
  const keyLandmarks = useMemo(
    () =>
      ACCESSIBLE_LOCATIONS.filter(
        (l) => l.type !== 'house' || l.id === 'mansion_escape'
      ).map((l) => ({
        ...l,
        dist: Math.round(Math.hypot(l.entryX - telemetry.playerX, l.entryZ - telemetry.playerZ))
      })).sort((a, b) => a.dist - b.dist),
    [telemetry.playerX, telemetry.playerZ]
  );

  if (!isOpen) return null;

  const selectedLoc = keyLandmarks.find((l) => l.id === selectedLocId) ?? null;
  const headingDeg = (-telemetry.playerHeading * 180) / Math.PI;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 pointer-events-auto">
      <div className="w-full max-w-4xl bg-[#ebe0c5] text-stone-900 rounded-xl border-4 border-stone-800 shadow-[0_28px_80px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Folded Field Atlas Header */}
        <div className="bg-stone-900 text-[#f3ead3] px-4 py-3 flex items-center justify-between border-b-2 border-stone-700 shrink-0">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm sm:text-base font-bold tracking-wide">
                {getInventoryLabel('physicalMapTitle', language)}
              </h2>
              <p className="text-[11px] text-stone-400 tabular-nums">
                GPS Offline · X: {Math.round(telemetry.playerX)}m · Z: {Math.round(telemetry.playerZ)}m ·{' '}
                {telemetry.zoneName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-bold border border-stone-600"
          >
            <X className="w-4 h-4" />
            <span>{t(language, 'common.close')} [N]</span>
          </button>
        </div>

        {/* Main Split: Printed Map Sheet + Landmark Bearing Table */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-0">
          {/* Paper Map Sheet with Fold Lines & Grid Ticks */}
          <div className="relative p-4 bg-[#e5d7b5] border-b lg:border-b-0 lg:border-r-2 border-stone-700/40 flex flex-col items-center justify-center">
            <div className="relative w-full aspect-square max-w-[440px] bg-[#d8c9a3] border-2 border-stone-800 shadow-inner rounded overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {atlasZones.map((z, idx) => {
                  const x1 = toPaperX(z.maxX);
                  const x2 = toPaperX(z.minX);
                  const y1 = toPaperY(z.maxZ);
                  const y2 = toPaperY(z.minZ);
                  return (
                    <rect
                      key={`pmz-${idx}`}
                      x={x1}
                      y={y1}
                      width={Math.max(1, x2 - x1)}
                      height={Math.max(1, y2 - y1)}
                      fill={
                        z.biome === 'desert'
                          ? '#d6b683'
                          : z.biome === 'forest'
                          ? '#b9caa3'
                          : '#c9c4b5'
                      }
                      opacity={0.78}
                    />
                  );
                })}

                {/* City Grid Blocks */}
                {blocks.map((b, i) => {
                  const x1 = toPaperX(b.maxX);
                  const x2 = toPaperX(b.minX);
                  const y1 = toPaperY(b.maxZ);
                  const y2 = toPaperY(b.minZ);
                  return (
                    <rect
                      key={`pmb-${i}`}
                      x={x1}
                      y={y1}
                      width={Math.max(0.8, x2 - x1)}
                      height={Math.max(0.8, y2 - y1)}
                      fill="#78716c"
                      opacity={0.42}
                      stroke="#57534e"
                      strokeWidth="0.18"
                    />
                  );
                })}

                {/* Printed Fold Creases & Cartographic Grid */}
                {[20, 40, 60, 80].map((g) => (
                  <g key={`grid-${g}`}>
                    <line x1={g} y1={0} x2={g} y2={100} stroke="#44403c" strokeWidth="0.18" strokeDasharray="1.5 1.5" opacity={0.45} />
                    <line x1={0} y1={g} x2={100} y2={g} stroke="#44403c" strokeWidth="0.18" strokeDasharray="1.5 1.5" opacity={0.45} />
                  </g>
                ))}
                <line x1={50} y1={0} x2={50} y2={100} stroke="#292524" strokeWidth="0.35" opacity={0.3} />
                <line x1={0} y1={50} x2={100} y2={50} stroke="#292524" strokeWidth="0.35" opacity={0.3} />

                {/* Sightline to Selected Paper Landmark */}
                {selectedLoc && (
                  <line
                    x1={toPaperX(telemetry.playerX)}
                    y1={toPaperY(telemetry.playerZ)}
                    x2={toPaperX(selectedLoc.entryX)}
                    y2={toPaperY(selectedLoc.entryZ)}
                    stroke="#b91c1c"
                    strokeWidth="1.2"
                    strokeDasharray="2 1"
                  />
                )}

                {/* Landmark Pins */}
                {keyLandmarks.map((loc) => {
                  const isSel = selectedLocId === loc.id;
                  const pinColor =
                    loc.type === 'hospital'
                      ? '#dc2626'
                      : loc.type === 'police_station'
                      ? '#1d4ed8'
                      : loc.type === 'mansion'
                      ? '#b45309'
                      : loc.type === 'workshop'
                      ? '#047857'
                      : '#292524';
                  return (
                    <g
                      key={loc.id}
                      onClick={() => setSelectedLocId(loc.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={toPaperX(loc.entryX)}
                        cy={toPaperY(loc.entryZ)}
                        r={isSel ? '2.8' : '1.7'}
                        fill={pinColor}
                        stroke="#fafaf9"
                        strokeWidth="0.45"
                      />
                    </g>
                  );
                })}

                {/* Player Compass Needle */}
                <g transform={`translate(${toPaperX(telemetry.playerX)}, ${toPaperY(telemetry.playerZ)}) rotate(${headingDeg})`}>
                  <polygon points="0,-4 2.7,2.8 0,1.4 -2.7,2.8" fill="#b91c1c" stroke="#1c1917" strokeWidth="0.6" />
                </g>
              </svg>

              {/* Paper Corner Compass Stamp */}
              <div className="absolute top-2 right-2 bg-[#f4ecd8]/90 border border-stone-700 px-2 py-1 rounded text-[10px] font-bold text-stone-800 shadow">
                N ↑ · ATLAS GPI
              </div>
            </div>

            {selectedLoc && (
              <div className="mt-2.5 w-full max-w-[440px] bg-[#f4ecd8] border border-stone-700 rounded-lg px-3 py-2 flex items-center justify-between text-xs shadow-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <Navigation className="w-4 h-4 text-red-700 shrink-0" />
                  <span className="font-bold truncate">{selectedLoc.name}</span>
                </div>
                <span className="font-mono font-bold text-red-800 tabular-nums shrink-0">
                  {selectedLoc.dist}m
                </span>
              </div>
            )}
          </div>

          {/* Printed Directory */}
          <div className="p-3 bg-[#efe6cf] flex flex-col gap-1.5 max-h-[460px] overflow-y-auto">
            <div className="text-[11px] font-bold uppercase tracking-wider text-stone-700 pb-1 border-b border-stone-600/30">
              Pontos & Refúgios do Atlas ({keyLandmarks.length})
            </div>
            {keyLandmarks.map((loc) => {
              const active = selectedLocId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLocId(loc.id)}
                  className={`w-full text-left px-2.5 py-2 rounded border flex items-center justify-between gap-2 transition text-xs ${
                    active
                      ? 'bg-stone-800 text-[#f3ead3] border-stone-900'
                      : 'bg-[#f6efdc] hover:bg-[#e7d9b8] text-stone-900 border-stone-500/40'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-400' : 'text-red-700'}`} />
                    <div className="min-w-0">
                      <span className="font-bold block truncate">{loc.name}</span>
                      <span className={`text-[10px] block truncate ${active ? 'text-stone-300' : 'text-stone-600'}`}>
                        {loc.subtitle}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-bold tabular-nums shrink-0">{loc.dist}m</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
