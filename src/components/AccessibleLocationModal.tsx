import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Coins,
  DoorOpen,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  TreePine,
  UserCheck,
  Warehouse,
  Wrench,
  Zap,
  ShieldAlert,
  Crown,
  Hammer,
  CarFront,
  Music2
} from 'lucide-react';
import {
  AccessibleLocationDef,
  AccessibleLocationType,
  LocationActionDef,
  PlayerProfile
} from '../types/game';
import { GameTelemetry } from '../game/threeEngine';

interface AccessibleLocationModalProps {
  location: AccessibleLocationDef;
  profile: PlayerProfile;
  telemetry: GameTelemetry;
  cooldowns: Record<string, number>;
  onExecuteAction: (location: AccessibleLocationDef, action: LocationActionDef) => { ok: boolean; message: string };
  onClose: () => void;
}

const TYPE_LABELS: Record<AccessibleLocationType, string> = {
  convenience_store: 'Loja de Conveniência',
  building: 'Edifício Corporativo',
  mansion: 'Mansão dos Fugitivos',
  workshop: 'Oficina & Clube',
  cabin: 'Refúgio Florestal',
  warehouse: 'Galpão Industrial',
  bunker: 'Bunker Subterrâneo',
  parking_garage: 'Estacionamento & Rampa',
  destructible_building: 'Prédio Destrutível',
  nightclub: 'Clube Noturno'
};

function renderTypeIcon(type: AccessibleLocationType, className = 'w-5 h-5') {
  switch (type) {
    case 'convenience_store':
      return <ShoppingBag className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'mansion':
      return <Crown className={className} />;
    case 'workshop':
      return <Wrench className={className} />;
    case 'cabin':
      return <TreePine className={className} />;
    case 'warehouse':
      return <Warehouse className={className} />;
    case 'bunker':
      return <ShieldCheck className={className} />;
    case 'parking_garage':
      return <CarFront className={className} />;
    case 'destructible_building':
      return <Hammer className={className} />;
    case 'nightclub':
      return <Music2 className={className} />;
  }
}

const InteriorIllustration: React.FC<{ location: AccessibleLocationDef; onClose: () => void }> = ({
  location,
  onClose
}) => {
  const accent = location.accentHex;
  return (
    <div className="relative w-full h-36 sm:h-40 bg-zinc-900 border-b border-zinc-800 overflow-hidden">
      <svg
        viewBox="0 0 640 160"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="interiorBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#09090b" />
            <stop offset="100%" stopColor="#18181b" />
          </linearGradient>
          <linearGradient id="windowGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        <rect width="640" height="160" fill="url(#interiorBg)" />

        {/* Architectural perspective grid */}
        <line x1="0" y1="130" x2="640" y2="130" stroke="#27272a" strokeWidth="1.5" />
        <line x1="80" y1="0" x2="40" y2="160" stroke="#27272a" strokeWidth="1" />
        <line x1="560" y1="0" x2="600" y2="160" stroke="#27272a" strokeWidth="1" />

        {location.type === 'convenience_store' && (
          <>
            {/* Illuminated refrigerated shelves & front counter */}
            <rect x="65" y="28" width="130" height="86" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="75" y="38" width="110" height="18" fill="url(#windowGlow)" />
            <rect x="75" y="64" width="110" height="18" fill="url(#windowGlow)" />
            <rect x="75" y="90" width="110" height="16" fill="#27272a" />

            <rect x="230" y="28" width="130" height="86" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="240" y="38" width="110" height="18" fill="url(#windowGlow)" />
            <rect x="240" y="64" width="110" height="18" fill="url(#windowGlow)" />

            <rect x="395" y="82" width="180" height="48" rx="3" fill="#27272a" stroke={accent} strokeWidth="1.5" />
            <rect x="440" y="54" width="54" height="28" rx="2" fill="#09090b" stroke="#52525b" />
            <text x="467" y="72" textAnchor="middle" fill={accent} fontSize="10" fontWeight="bold" fontFamily="monospace">
              24H CAIXA
            </text>
          </>
        )}

        {location.type === 'building' && (
          <>
            {/* Glass corporate atrium & city skyline outside */}
            <rect x="55" y="18" width="530" height="104" rx="4" fill="url(#windowGlow)" stroke="#3f3f46" strokeWidth="2" />
            <rect x="95" y="42" width="44" height="80" fill="#09090b" opacity="0.65" />
            <rect x="160" y="28" width="60" height="94" fill="#09090b" opacity="0.7" />
            <rect x="255" y="50" width="50" height="72" fill="#09090b" opacity="0.65" />
            <rect x="430" y="34" width="66" height="88" fill="#09090b" opacity="0.7" />
            <line x1="220" y1="18" x2="220" y2="122" stroke="#3f3f46" strokeWidth="2" />
            <line x1="420" y1="18" x2="420" y2="122" stroke="#3f3f46" strokeWidth="2" />
            <rect x="275" y="102" width="90" height="28" fill="#18181b" stroke={accent} strokeWidth="1.5" />
          </>
        )}

        {location.type === 'mansion' && (
          <>
            {/* Panoramic Monte Alta Vista glass terrace + pool reflection + twin fugitive crest */}
            <rect x="50" y="16" width="540" height="96" rx="4" fill="url(#windowGlow)" stroke={accent} strokeWidth="1.5" />
            <polygon points="50,112 180,68 310,94 460,54 590,112" fill="#09090b" opacity="0.75" />
            <circle cx="515" cy="40" r="14" fill={accent} opacity="0.25" />
            <rect x="85" y="116" width="180" height="18" rx="2" fill="#0891b2" opacity="0.6" />
            <rect x="340" y="88" width="190" height="44" rx="3" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
            <text x="435" y="114" textAnchor="middle" fill={accent} fontSize="11" fontWeight="bold" fontFamily="monospace">
              ESCONDERIJO · LUCA & MIGUEL
            </text>
          </>
        )}

        {(location.type === 'workshop' || location.type === 'warehouse') && (
          <>
            {/* Steel trusses, rolling shutter & hydraulic bay */}
            <rect x="90" y="22" width="240" height="106" fill="#09090b" stroke="#3f3f46" strokeWidth="2" />
            <line x1="90" y1="44" x2="330" y2="44" stroke="#27272a" strokeWidth="2" />
            <line x1="90" y1="66" x2="330" y2="66" stroke="#27272a" strokeWidth="2" />
            <line x1="90" y1="88" x2="330" y2="88" stroke="#27272a" strokeWidth="2" />
            <rect x="365" y="42" width="180" height="86" fill="#18181b" stroke={accent} strokeWidth="1.5" />
            <rect x="385" y="58" width="140" height="14" fill={accent} opacity="0.22" />
            <rect x="385" y="84" width="60" height="32" fill="#27272a" />
            <rect x="460" y="84" width="60" height="32" fill="#27272a" />
          </>
        )}

        {location.type === 'cabin' && (
          <>
            {/* Timber A-frame beams & pine forest window */}
            <polygon points="320,10 60,130 580,130" fill="#18181b" stroke="#57534e" strokeWidth="3" />
            <rect x="235" y="44" width="170" height="68" fill="url(#windowGlow)" stroke="#78350f" strokeWidth="3" />
            <polygon points="260,112 285,68 310,112" fill="#09090b" opacity="0.8" />
            <polygon points="325,112 355,60 385,112" fill="#09090b" opacity="0.8" />
            <rect x="115" y="96" width="76" height="34" fill="#292524" stroke={accent} strokeWidth="1.5" />
          </>
        )}

        {location.type === 'bunker' && (
          <>
            {/* Reinforced circular blast vault door */}
            <rect x="60" y="16" width="520" height="114" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <circle cx="215" cy="76" r="46" fill="#09090b" stroke={accent} strokeWidth="4" />
            <circle cx="215" cy="76" r="28" fill="#27272a" stroke="#52525b" strokeWidth="2" />
            <line x1="175" y1="76" x2="255" y2="76" stroke={accent} strokeWidth="2.5" />
            <line x1="215" y1="36" x2="215" y2="116" stroke={accent} strokeWidth="2.5" />
            <rect x="320" y="44" width="215" height="64" fill="#09090b" stroke="#3f3f46" strokeWidth="1.5" />
            <text x="427" y="72" textAnchor="middle" fill={accent} fontSize="11" fontWeight="bold" fontFamily="monospace">
              COMPORTA BLINDADA ATIVA
            </text>
            <text x="427" y="92" textAnchor="middle" fill="#a1a1aa" fontSize="10" fontFamily="monospace">
              HEAT POLICIAL: ZERADO
            </text>
          </>
        )}

        {location.type === 'parking_garage' && (
          <>
            {/* Open-air parking lot & giant wooden jump ramp */}
            <rect x="45" y="110" width="550" height="24" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            <polygon points="180,112 465,32 490,112" fill="#78350f" stroke={accent} strokeWidth="2.5" />
            <line x1="240" y1="95" x2="245" y2="112" stroke="#451a03" strokeWidth="3" />
            <line x1="320" y1="73" x2="325" y2="112" stroke="#451a03" strokeWidth="3" />
            <line x1="400" y1="50" x2="405" y2="112" stroke="#451a03" strokeWidth="3" />
            <rect x="75" y="76" width="82" height="36" fill="#27272a" stroke={accent} strokeWidth="1.5" />
            <text x="475" y="24" textAnchor="middle" fill={accent} fontSize="11" fontWeight="bold" fontFamily="monospace">
              RAMPA MADEIRA · SALTO LIVRE
            </text>
          </>
        )}

        {location.type === 'destructible_building' && (
          <>
            {/* Breached hall with shattered wall silhouette & glowing vault */}
            <rect x="65" y="18" width="510" height="112" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <polygon points="150,128 215,38 425,38 490,128" fill="url(#windowGlow)" stroke={accent} strokeWidth="2" />
            <polygon points="215,128 245,86 285,128" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
            <polygon points="365,128 405,78 440,128" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
            <rect x="275" y="54" width="90" height="44" fill="#09090b" stroke={accent} strokeWidth="1.8" />
            <text x="320" y="80" textAnchor="middle" fill={accent} fontSize="11" fontWeight="bold" fontFamily="monospace">
              PAREDE QUEBRÁVEL
            </text>
          </>
        )}

        {location.type === 'nightclub' && (
          <>
            {/* Sleek dark club lounge & neon fins */}
            <rect x="55" y="18" width="530" height="112" fill="#09090b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="100" y="34" width="16" height="82" fill={accent} opacity="0.55" />
            <rect x="145" y="34" width="16" height="82" fill={accent} opacity="0.35" />
            <rect x="480" y="34" width="16" height="82" fill={accent} opacity="0.35" />
            <rect x="524" y="34" width="16" height="82" fill={accent} opacity="0.55" />
            <rect x="220" y="48" width="200" height="58" rx="4" fill="#18181b" stroke={accent} strokeWidth="2" />
            <text x="320" y="81" textAnchor="middle" fill={accent} fontSize="12" fontWeight="bold" fontFamily="monospace">
              VORTEX CLUB · VIP
            </text>
          </>
        )}
      </svg>

      <div className="absolute inset-x-0 bottom-0 px-5 py-3 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent flex items-end justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-lg bg-zinc-950 border flex items-center justify-center shrink-0"
            style={{ borderColor: location.accentHex, color: location.accentHex }}
          >
            {renderTypeIcon(location.type)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-zinc-400">
              <span>{TYPE_LABELS[location.type]}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{location.district}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-50 truncate">
              {location.name}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
        >
          <DoorOpen className="w-4 h-4 text-amber-400" />
          <span>Sair (ESC)</span>
        </button>
      </div>
    </div>
  );
};

export const AccessibleLocationModal: React.FC<AccessibleLocationModalProps> = ({
  location,
  profile,
  telemetry,
  cooldowns,
  onExecuteAction,
  onClose
}) => {
  const [selectedSpeaker, setSelectedSpeaker] = useState<'primary' | 'secondary'>('primary');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setSelectedSpeaker('primary');
    setFeedback(null);
  }, [location.id]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeNpcName =
    selectedSpeaker === 'secondary' && location.secondaryNpc
      ? location.secondaryNpc.name
      : location.npcName;
  const activeNpcRole =
    selectedSpeaker === 'secondary' && location.secondaryNpc
      ? location.secondaryNpc.role
      : location.npcRole;
  const activeNpcLines =
    selectedSpeaker === 'secondary' && location.secondaryNpc
      ? location.secondaryNpc.dialogue
      : location.npcDialogue;

  const handleActionClick = (action: LocationActionDef) => {
    const result = onExecuteAction(location, action);
    setFeedback({ ok: result.ok, text: result.message });
    setNowMs(Date.now());
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-3 sm:p-6 bg-zinc-950/75">
      <div className="w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <InteriorIllustration location={location} onClose={onClose} />

        {/* Live Status Strip */}
        <div className="px-5 py-2.5 bg-zinc-900 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-zinc-300 flex-1 min-w-[220px] leading-snug">{location.description}</p>
          <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold">
              <Coins className="w-3.5 h-3.5" />
              <span>${profile.cash.toLocaleString()}</span>
            </div>
            <div className="text-zinc-300">
              Saúde: <span className="font-bold text-zinc-100">{Math.round(telemetry.playerHealth)}%</span>
            </div>
            <div className="text-zinc-300">
              Nitro: <span className="font-bold text-zinc-100">{telemetry.nitroAmount}%</span>
            </div>
            {telemetry.isPolicePursuing && (
              <div className="flex items-center gap-1 text-amber-400 font-bold">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>PERSEGUIÇÃO ATIVA</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Column: NPC Interaction (Luca & Miguel or Local Manager) */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3 h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                  <span>Contato no Local</span>
                </span>
                {location.secondaryNpc && (
                  <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSelectedSpeaker('primary')}
                      className={`px-2 py-1 text-[11px] font-bold rounded transition whitespace-nowrap ${
                        selectedSpeaker === 'primary'
                          ? 'bg-amber-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {location.npcName.split(' ')[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSpeaker('secondary')}
                      className={`px-2 py-1 text-[11px] font-bold rounded transition whitespace-nowrap ${
                        selectedSpeaker === 'secondary'
                          ? 'bg-amber-500 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {location.secondaryNpc.name.split(' ')[0]}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
                <div
                  className="w-10 h-10 rounded-lg bg-zinc-950 border flex items-center justify-center font-mono font-bold text-sm shrink-0"
                  style={{ borderColor: location.accentHex, color: location.accentHex }}
                >
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-zinc-100 truncate">{activeNpcName}</div>
                  <div className="text-[11px] text-zinc-400 truncate">{activeNpcRole}</div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 text-xs text-zinc-200 leading-relaxed">
                {activeNpcLines.map((line, idx) => (
                  <p key={idx} className="bg-zinc-950 border border-zinc-800/90 rounded-lg p-3">
                    "{line}"
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Services, Purchases & Hideout Actions */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Serviços & Ações Disponíveis</span>
              </span>
              <span className="text-[11px] text-zinc-500">{location.subtitle}</span>
            </div>

            {feedback && (
              <div
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                  feedback.ok
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                    : 'bg-red-950/60 border-red-500/50 text-red-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {location.actions.map((act) => {
                const cdUntil = cooldowns[act.id] ?? 0;
                const remainingSec = Math.max(0, Math.ceil((cdUntil - nowMs) / 1000));
                const onCooldown = remainingSec > 0;
                const cantAfford = act.cost > 0 && profile.cash < act.cost;
                const clearNotNeeded = act.effect === 'clear_police' && !telemetry.isPolicePursuing;
                const disabled = onCooldown || cantAfford;

                return (
                  <div
                    key={act.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-zinc-100">{act.label}</h3>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{act.description}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-mono tabular-nums">
                        {act.cost > 0 && (
                          <span className={cantAfford ? 'text-red-400 font-bold' : 'text-amber-400 font-bold'}>
                            Custo: ${act.cost.toLocaleString()}
                          </span>
                        )}
                        {act.cost === 0 && !act.rewardCash && (
                          <span className="text-emerald-400 font-bold">Gratuito no local</span>
                        )}
                        {act.rewardCash && (
                          <span className="text-emerald-400 font-bold">
                            Recompensa: +${act.rewardCash.toLocaleString()}
                          </span>
                        )}
                        {act.rewardRep && (
                          <span className="text-zinc-300">+{act.rewardRep} REP</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleActionClick(act)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition ${
                        disabled
                          ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                          : clearNotNeeded
                          ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
                          : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow'
                      }`}
                    >
                      {onCooldown
                        ? `Aguarde ${remainingSec}s`
                        : cantAfford
                        ? 'Saldo insuficiente'
                        : clearNotNeeded
                        ? 'Sem perseguição'
                        : act.cost > 0
                        ? `Pagar $${act.cost.toLocaleString()}`
                        : act.rewardCash
                        ? `Receber +$${act.rewardCash.toLocaleString()}`
                        : 'Executar'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
