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
  Music2,
  Home,
  Flame,
  HeartPulse,
  Landmark,
  Coffee,
  Pill
} from 'lucide-react';
import {
  AccessibleLocationDef,
  AccessibleLocationType,
  GameLanguage,
  LocationActionDef,
  PlayerProfile
} from '../types/game';
import { GameTelemetry } from '../game/threeEngine';
import {
  getLocationTypeLabel,
  localizeActionText,
  localizeHouseSubtitle,
  normalizeLanguage,
  t
} from '../i18n/translations';

interface AccessibleLocationModalProps {
  location: AccessibleLocationDef;
  profile: PlayerProfile;
  telemetry: GameTelemetry;
  cooldowns: Record<string, number>;
  onExecuteAction: (location: AccessibleLocationDef, action: LocationActionDef) => { ok: boolean; message: string };
  onClose: () => void;
}

function renderTypeIcon(type: AccessibleLocationType, className = 'w-5 h-5') {
  switch (type) {
    case 'convenience_store':
      return <ShoppingBag className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'skyscraper':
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
    case 'house':
      return <Home className={className} />;
    case 'police_station':
      return <ShieldAlert className={className} />;
    case 'fire_station':
      return <Flame className={className} />;
    case 'hospital':
      return <HeartPulse className={className} />;
    case 'bank':
      return <Landmark className={className} />;
    case 'cafe_diner':
      return <Coffee className={className} />;
    case 'pharmacy':
      return <Pill className={className} />;
  }
}

const InteriorIllustration: React.FC<{
  location: AccessibleLocationDef;
  lang: GameLanguage;
  onClose: () => void;
}> = ({ location, lang, onClose }) => {
  const accent = location.accentHex;
  const typeLabel = getLocationTypeLabel(location.type, lang);
  const subtitleLabel =
    location.type === 'house' && location.houseStyle
      ? localizeHouseSubtitle(location.houseStyle, lang)
      : location.subtitle;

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
        <line x1="0" y1="130" x2="640" y2="130" stroke="#27272a" strokeWidth="1.5" />
        <line x1="80" y1="0" x2="40" y2="160" stroke="#27272a" strokeWidth="1" />
        <line x1="560" y1="0" x2="600" y2="160" stroke="#27272a" strokeWidth="1" />

        {location.type === 'convenience_store' && (
          <>
            <rect x="65" y="28" width="130" height="86" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="75" y="38" width="110" height="18" fill="url(#windowGlow)" />
            <rect x="75" y="64" width="110" height="18" fill="url(#windowGlow)" />
            <rect x="230" y="28" width="130" height="86" rx="4" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="240" y="38" width="110" height="18" fill="url(#windowGlow)" />
            <rect x="395" y="82" width="180" height="48" rx="3" fill="#27272a" stroke={accent} strokeWidth="1.5" />
            <rect x="440" y="54" width="54" height="28" rx="2" fill="#09090b" stroke="#52525b" />
            <text x="467" y="72" textAnchor="middle" fill={accent} fontSize="10" fontWeight="bold" fontFamily="monospace">
              24H
            </text>
          </>
        )}

        {(location.type === 'building' || location.type === 'skyscraper') && (
          <>
            <rect x="55" y="18" width="530" height="104" rx="4" fill="url(#windowGlow)" stroke="#3f3f46" strokeWidth="2" />
            <rect x="95" y="36" width="44" height="86" fill="#09090b" opacity="0.65" />
            <rect x="160" y="22" width="60" height="100" fill="#09090b" opacity="0.7" />
            <rect x="255" y="40" width="50" height="82" fill="#09090b" opacity="0.65" />
            <rect x="430" y="24" width="66" height="98" fill="#09090b" opacity="0.7" />
            <rect x="275" y="102" width="90" height="28" fill="#18181b" stroke={accent} strokeWidth="1.5" />
          </>
        )}

        {location.type === 'house' && (
          <>
            {/* Living room window, sofa, rug & bedroom doorway */}
            <rect x="65" y="24" width="160" height="72" rx="3" fill="url(#windowGlow)" stroke="#52525b" strokeWidth="2" />
            <line x1="145" y1="24" x2="145" y2="96" stroke="#3f3f46" strokeWidth="2" />
            <rect x="255" y="76" width="135" height="40" rx="4" fill="#27272a" stroke={accent} strokeWidth="1.5" />
            <rect x="265" y="64" width="115" height="18" rx="2" fill="#3f3f46" />
            <rect x="425" y="34" width="130" height="96" rx="2" fill="#18181b" stroke="#52525b" strokeWidth="2" />
            <rect x="445" y="72" width="90" height="44" rx="2" fill="#27272a" stroke={accent} strokeWidth="1.2" />
            <circle cx="322" cy="36" r="10" fill={accent} opacity="0.35" />
          </>
        )}

        {location.type === 'police_station' && (
          <>
            <rect x="60" y="20" width="520" height="110" fill="#111827" stroke="#3b82f6" strokeWidth="2" />
            <rect x="95" y="38" width="140" height="72" fill="#09090b" stroke="#60a5fa" strokeWidth="1.5" />
            <rect x="255" y="38" width="130" height="72" fill="#09090b" stroke="#3f3f46" strokeWidth="1.5" />
            <rect x="415" y="42" width="130" height="68" fill="#1e293b" stroke="#93c5fd" strokeWidth="1.5" />
            <text x="165" y="79" textAnchor="middle" fill="#60a5fa" fontSize="11" fontWeight="bold" fontFamily="monospace">
              POLICE HQ
            </text>
          </>
        )}

        {location.type === 'fire_station' && (
          <>
            <rect x="60" y="20" width="520" height="110" fill="#18181b" stroke="#ef4444" strokeWidth="2" />
            <rect x="90" y="34" width="170" height="94" fill="#27272a" stroke="#ef4444" strokeWidth="2" />
            <rect x="300" y="44" width="240" height="74" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
            <text x="175" y="86" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="bold" fontFamily="monospace">
              BAY 01 · FIRE
            </text>
          </>
        )}

        {(location.type === 'hospital' || location.type === 'pharmacy') && (
          <>
            <rect x="65" y="22" width="510" height="106" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <rect x="295" y="36" width="50" height="16" fill="#ef4444" />
            <rect x="312" y="19" width="16" height="50" fill="#ef4444" />
            <rect x="100" y="84" width="165" height="38" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="375" y="84" width="165" height="38" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
          </>
        )}

        {location.type === 'bank' && (
          <>
            <rect x="60" y="20" width="520" height="110" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />
            <circle cx="195" cy="75" r="38" fill="#09090b" stroke="#f59e0b" strokeWidth="3.5" />
            <circle cx="195" cy="75" r="20" fill="#27272a" stroke="#d97706" strokeWidth="2" />
            <rect x="300" y="42" width="230" height="72" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
            <text x="415" y="82" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="bold" fontFamily="monospace">
              RESERVE VAULT
            </text>
          </>
        )}

        {location.type === 'cafe_diner' && (
          <>
            <rect x="60" y="22" width="520" height="108" fill="#1c1917" stroke={accent} strokeWidth="2" />
            <rect x="90" y="64" width="220" height="44" rx="4" fill="#292524" stroke={accent} strokeWidth="1.5" />
            <rect x="360" y="36" width="180" height="72" rx="4" fill="url(#windowGlow)" stroke="#57534e" strokeWidth="2" />
          </>
        )}

        {location.type === 'mansion' && (
          <>
            <rect x="50" y="16" width="540" height="96" rx="4" fill="url(#windowGlow)" stroke={accent} strokeWidth="1.5" />
            <polygon points="50,112 180,68 310,94 460,54 590,112" fill="#09090b" opacity="0.75" />
            <circle cx="515" cy="40" r="14" fill={accent} opacity="0.25" />
            <rect x="85" y="116" width="180" height="18" rx="2" fill="#0891b2" opacity="0.6" />
            <rect x="340" y="88" width="190" height="44" rx="3" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
            <text x="435" y="114" textAnchor="middle" fill={accent} fontSize="11" fontWeight="bold" fontFamily="monospace">
              LUCA &amp; MIGUEL
            </text>
          </>
        )}

        {(location.type === 'workshop' || location.type === 'warehouse') && (
          <>
            <rect x="90" y="22" width="240" height="106" fill="#09090b" stroke="#3f3f46" strokeWidth="2" />
            <line x1="90" y1="44" x2="330" y2="44" stroke="#27272a" strokeWidth="2" />
            <line x1="90" y1="66" x2="330" y2="66" stroke="#27272a" strokeWidth="2" />
            <rect x="365" y="42" width="180" height="86" fill="#18181b" stroke={accent} strokeWidth="1.5" />
            <rect x="385" y="58" width="140" height="14" fill={accent} opacity="0.22" />
          </>
        )}

        {location.type === 'cabin' && (
          <>
            <polygon points="320,10 60,130 580,130" fill="#18181b" stroke="#57534e" strokeWidth="3" />
            <rect x="235" y="44" width="170" height="68" fill="url(#windowGlow)" stroke="#78350f" strokeWidth="3" />
            <polygon points="260,112 285,68 310,112" fill="#09090b" opacity="0.8" />
            <polygon points="325,112 355,60 385,112" fill="#09090b" opacity="0.8" />
          </>
        )}

        {location.type === 'bunker' && (
          <>
            <rect x="60" y="16" width="520" height="114" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <circle cx="215" cy="76" r="46" fill="#09090b" stroke={accent} strokeWidth="4" />
            <circle cx="215" cy="76" r="28" fill="#27272a" stroke="#52525b" strokeWidth="2" />
            <rect x="320" y="44" width="215" height="64" fill="#09090b" stroke="#3f3f46" strokeWidth="1.5" />
          </>
        )}

        {location.type === 'parking_garage' && (
          <>
            <rect x="45" y="110" width="550" height="24" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            <polygon points="180,112 465,32 490,112" fill="#78350f" stroke={accent} strokeWidth="2.5" />
          </>
        )}

        {location.type === 'destructible_building' && (
          <>
            <rect x="65" y="18" width="510" height="112" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            <polygon points="150,128 215,38 425,38 490,128" fill="url(#windowGlow)" stroke={accent} strokeWidth="2" />
            <rect x="275" y="54" width="90" height="44" fill="#09090b" stroke={accent} strokeWidth="1.8" />
          </>
        )}

        {location.type === 'nightclub' && (
          <>
            <rect x="55" y="18" width="530" height="112" fill="#09090b" stroke="#3f3f46" strokeWidth="2" />
            <rect x="100" y="34" width="16" height="82" fill={accent} opacity="0.55" />
            <rect x="524" y="34" width="16" height="82" fill={accent} opacity="0.55" />
            <rect x="220" y="48" width="200" height="58" rx="4" fill="#18181b" stroke={accent} strokeWidth="2" />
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
              <span>{typeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{location.district}</span>
              {location.floors && location.floors > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-zinc-300">{location.floors}F</span>
                </>
              )}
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
          <span>{t(lang, 'loc.exitBuilding')} (ESC)</span>
        </button>
      </div>
      <span className="sr-only">{subtitleLabel}</span>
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
  const lang = normalizeLanguage(profile.language);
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

  const subtitleLabel =
    location.type === 'house' && location.houseStyle
      ? localizeHouseSubtitle(location.houseStyle, lang)
      : location.subtitle;

  return (
    <div className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-3 sm:p-6 bg-zinc-950/80">
      <div className="w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <InteriorIllustration location={location} lang={lang} onClose={onClose} />

        {/* Live Status Strip */}
        <div className="px-5 py-2.5 bg-zinc-900 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-zinc-300 flex-1 min-w-[220px] leading-snug">
            {location.type === 'house' ? `${t(lang, 'loc.houseInteriorBadge')} · ${location.description}` : location.description}
          </p>
          <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold">
              <Coins className="w-3.5 h-3.5" />
              <span>${profile.cash.toLocaleString()}</span>
            </div>
            <div className="text-zinc-300">
              {t(lang, 'hud.hp')}: <span className="font-bold text-zinc-100">{Math.round(telemetry.playerHealth)}%</span>
            </div>
            <div className="text-zinc-300">
              {t(lang, 'hud.nitro')}: <span className="font-bold text-zinc-100">{telemetry.nitroAmount}%</span>
            </div>
            {telemetry.isPolicePursuing && (
              <div className="flex items-center gap-1 text-amber-400 font-bold">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{t(lang, 'hud.heat')}</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Column: NPC Interaction */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3 h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t(lang, 'loc.npcSpeaking')}</span>
                </span>
                {location.secondaryNpc && (
                  <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSelectedSpeaker('primary')}
                      className={`px-2 py-1 text-[11px] font-bold rounded transition whitespace-nowrap ${
                        selectedSpeaker === 'primary'
                          ? 'bg-stone-200 text-zinc-950'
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
                          ? 'bg-stone-200 text-zinc-950'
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

          {/* Right Column: Interactive Services */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>{t(lang, 'loc.actionsTitle')}</span>
              </span>
              <span className="text-[11px] text-zinc-500 truncate">{subtitleLabel}</span>
            </div>

            {feedback && (
              <div
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                  feedback.ok
                    ? 'bg-zinc-900 border-[#b3893b]/60 text-stone-200'
                    : 'bg-red-950/60 border-red-800/70 text-red-300'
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
                const locAct = localizeActionText(act.effect, act.label, act.description, lang);

                return (
                  <div
                    key={act.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-zinc-100">{locAct.label}</h3>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{locAct.description}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-mono tabular-nums">
                        {act.cost > 0 && (
                          <span className={cantAfford ? 'text-red-400 font-bold' : 'text-[#d4a954] font-bold'}>
                            -${act.cost.toLocaleString()}
                          </span>
                        )}
                        {act.cost === 0 && !act.rewardCash && (
                          <span className="text-stone-300 font-bold">{t(lang, 'common.free')}</span>
                        )}
                        {act.rewardCash && (
                          <span className="text-stone-200 font-bold">
                            +${act.rewardCash.toLocaleString()}
                          </span>
                        )}
                        {act.rewardRep && (
                          <span className="text-zinc-300">+{act.rewardRep} {t(lang, 'common.rep')}</span>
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
                          : 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 shadow'
                      }`}
                    >
                      {onCooldown
                        ? t(lang, 'loc.cooldown', { sec: remainingSec })
                        : cantAfford
                        ? t(lang, 'loc.insufficientCash')
                        : act.cost > 0
                        ? `-$${act.cost.toLocaleString()}`
                        : act.rewardCash
                        ? `+$${act.rewardCash.toLocaleString()}`
                        : t(lang, 'loc.executeAction')}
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
