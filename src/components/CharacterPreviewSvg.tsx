import React, { useId } from 'react';
import { CharacterProfileConfig } from '../types/game';

interface CharacterPreviewSvgProps {
  character: CharacterProfileConfig;
  className?: string;
}

export const CharacterPreviewSvg: React.FC<CharacterPreviewSvgProps> = ({
  character,
  className = 'w-44 h-60'
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `charStudioBg_${uid}`;
  const carbonId = `charCarbonWeave_${uid}`;
  const leatherId = `charLeatherSheen_${uid}`;

  const widthFactor =
    character.build === 'slim'
      ? 0.86
      : character.build === 'muscular'
      ? 1.12
      : character.build === 'heavy'
      ? 1.18
      : character.build === 'athletic'
      ? 1.04
      : 1.0;

  const heightScale = Math.max(0.88, Math.min(1.12, (character.heightCm ?? 172) / 172));

  const torsoW = 54 * widthFactor;
  const torsoX = 80 - torsoW / 2;
  const armW = (character.build === 'muscular' ? 16 : 14) * Math.min(1.14, widthFactor);
  const armLeftX = torsoX - armW - 3;
  const armRightX = torsoX + torsoW + 3;
  const legW = 19 * Math.min(1.12, widthFactor);
  const legLeftX = 80 - legW - 3;
  const legRightX = 83;

  const jacketStyle = character.jacketStyle ?? 'bomber';
  const jacketFinish = character.jacketFinish ?? 'leather';
  const accentColor = character.accentColor ?? '#b3893b';
  const shoeAccentColor = character.shoeAccentColor ?? accentColor;
  const gloves = character.gloves ?? 'racing';
  const emblem = character.emblem ?? 'lm_crest';
  const facialHair = character.facialHair ?? 'none';
  const facialHairColor = character.facialHairColor ?? character.hairColor;
  const tankTopColor = character.shirtColor || character.jacketColor;

  const handFill =
    gloves === 'none'
      ? character.skinTone
      : gloves === 'tactical'
      ? '#27272a'
      : '#111827';

  return (
    <svg
      viewBox="0 0 160 220"
      className={className}
      role="img"
      aria-label="Pré-visualização do personagem"
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="100%" stopColor="#09090b" />
        </radialGradient>
        <pattern id={carbonId} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="3" height="3" fill="#ffffff" fillOpacity="0.1" />
          <rect x="3" y="3" width="3" height="3" fill="#ffffff" fillOpacity="0.1" />
        </pattern>
        <linearGradient id={leatherId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <rect width="160" height="220" rx="12" fill={`url(#${bgId})`} />
      <ellipse cx="80" cy="204" rx="44" ry="7" fill="#000000" opacity="0.55" />

      <g transform={`translate(80, 200) scale(1, ${heightScale.toFixed(3)}) translate(-80, -200)`}>
        {/* Long / Medium Hair Behind Head */}
        {character.hairStyle === 'long' && (
          <rect x="56" y="36" width="48" height="46" rx="14" fill={character.hairColor} />
        )}
        {character.hairStyle === 'medium' && (
          <rect x="55" y="34" width="50" height="30" rx="12" fill={character.hairColor} />
        )}

        {/* Hoodie Rear Hood */}
        {jacketStyle === 'hoodie' && (
          <ellipse cx="80" cy="80" rx={torsoW * 0.44} ry="10" fill={character.jacketColor} stroke="#09090b" strokeWidth="1" />
        )}

        {/* Neck */}
        <rect x="72" y="70" width="16" height="14" rx="4" fill={character.skinTone} />

        {/* Legs & Shoes */}
        <rect x={legLeftX} y="138" width={legW} height="52" rx="5" fill={character.pantsColor} />
        <rect x={legRightX} y="138" width={legW} height="52" rx="5" fill={character.pantsColor} />
        {jacketStyle === 'racing_suit' && (
          <>
            <rect x={legLeftX + 2} y="140" width="3" height="46" fill={accentColor} />
            <rect x={legRightX + legW - 5} y="140" width="3" height="46" fill={accentColor} />
          </>
        )}
        <rect x={legLeftX - 2} y="186" width={legW + 4} height="13" rx="4" fill={character.shoeColor} />
        <rect x={legRightX - 2} y="186" width={legW + 4} height="13" rx="4" fill={character.shoeColor} />
        {/* Running / Sneaker Sole & Side Accent */}
        <rect x={legLeftX - 2} y="195" width={legW + 4} height="4" rx="2" fill={shoeAccentColor} />
        <rect x={legRightX - 2} y="195" width={legW + 4} height="4" rx="2" fill={shoeAccentColor} />
        <rect x={legLeftX + 1} y="190" width={legW - 4} height="2.2" rx="1" fill={shoeAccentColor} opacity="0.9" />
        <rect x={legRightX + 3} y="190" width={legW - 4} height="2.2" rx="1" fill={shoeAccentColor} opacity="0.9" />

        {/* Arms (Bare skin for Tank Top, Sleeves for other styles) */}
        {jacketStyle === 'tank_top' ? (
          <>
            <rect x={armLeftX} y="82" width={armW} height="48" rx="7" fill={character.skinTone} />
            <rect x={armRightX} y="82" width={armW} height="48" rx="7" fill={character.skinTone} />
            {/* Shoulder bicep shading */}
            <rect x={armLeftX + 1} y="83" width={armW - 2} height="16" rx="6" fill={character.skinTone} stroke="#000000" strokeOpacity="0.12" strokeWidth="1" />
            <rect x={armRightX + 1} y="83" width={armW - 2} height="16" rx="6" fill={character.skinTone} stroke="#000000" strokeOpacity="0.12" strokeWidth="1" />
          </>
        ) : (
          <>
            <rect x={armLeftX} y="82" width={armW} height="48" rx="6" fill={character.jacketColor} />
            <rect x={armRightX} y="82" width={armW} height="48" rx="6" fill={character.jacketColor} />
            {jacketFinish === 'carbon' && (
              <>
                <rect x={armLeftX} y="82" width={armW} height="48" rx="6" fill={`url(#${carbonId})`} />
                <rect x={armRightX} y="82" width={armW} height="48" rx="6" fill={`url(#${carbonId})`} />
              </>
            )}
            {jacketStyle === 'racing_suit' && (
              <>
                <rect x={armLeftX + 2} y="84" width="3" height="43" fill={accentColor} />
                <rect x={armRightX + armW - 5} y="84" width="3" height="43" fill={accentColor} />
              </>
            )}
          </>
        )}

        {gloves !== 'none' && (
          <>
            <rect x={armLeftX} y="123" width={armW} height="5" rx="2" fill={accentColor} />
            <rect x={armRightX} y="123" width={armW} height="5" rx="2" fill={accentColor} />
          </>
        )}
        <circle cx={armLeftX + armW / 2} cy="134" r="6" fill={handFill} />
        <circle cx={armRightX + armW / 2} cy="134" r="6" fill={handFill} />
        {gloves === 'tactical' && (
          <>
            <rect x={armLeftX + armW / 2 - 4} y="131" width="8" height="3" rx="1" fill={accentColor} />
            <rect x={armRightX + armW / 2 - 4} y="131" width="8" height="3" rx="1" fill={accentColor} />
          </>
        )}

        {/* Torso */}
        {jacketStyle === 'tank_top' ? (
          <>
            {/* Bare skin upper chest base + tank top garment */}
            <rect x={torsoX} y="80" width={torsoW} height="62" rx="8" fill={tankTopColor} stroke="#cbd5e1" strokeWidth="0.8" />
            <path
              d={`M ${torsoX + 10} 80 Q 80 98 ${torsoX + torsoW - 10} 80 Z`}
              fill={character.skinTone}
            />
            <rect x={torsoX + 2} y="80" width="8" height="12" rx="2" fill={tankTopColor} />
            <rect x={torsoX + torsoW - 10} y="80" width="8" height="12" rx="2" fill={tankTopColor} />
          </>
        ) : (
          <>
            <rect x={torsoX} y="80" width={torsoW} height="62" rx="8" fill={character.jacketColor} />
            {jacketFinish === 'carbon' && (
              <rect x={torsoX} y="80" width={torsoW} height="62" rx="8" fill={`url(#${carbonId})`} />
            )}
            {jacketFinish === 'leather' && (
              <rect x={torsoX} y="80" width={torsoW} height="62" rx="8" fill={`url(#${leatherId})`} />
            )}
          </>
        )}

        {/* Jacket Style Details */}
        {jacketStyle === 'racing_suit' ? (
          <>
            <rect x={torsoX + 6} y="81" width="4" height="58" fill={accentColor} />
            <rect x={torsoX + torsoW - 10} y="81" width="4" height="58" fill={accentColor} />
            <line x1="80" y1="81" x2="80" y2="136" stroke="#09090b" strokeWidth="1.5" />
            <rect x={torsoX + 1} y="133" width={torsoW - 2} height="6" rx="2" fill={accentColor} />
          </>
        ) : jacketStyle === 'hoodie' ? (
          <>
            <line x1="74" y1="81" x2="73" y2="104" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
            <line x1="86" y1="81" x2="87" y2="104" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
            <path
              d={`M ${torsoX + 9} 118 L ${torsoX + torsoW - 9} 118 L ${torsoX + torsoW - 6} 135 L ${torsoX + 6} 135 Z`}
              fill="#09090b"
              fillOpacity="0.25"
              stroke={accentColor}
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </>
        ) : jacketStyle === 'tactical_vest' ? (
          <>
            <rect x={80 - 11} y="81" width="22" height="58" rx="3" fill={character.shirtColor} />
            <rect x={torsoX + 7} y="87" width={torsoW - 14} height="44" rx="4" fill="#111827" stroke="#3f3f46" strokeWidth="1.2" />
            <rect x={torsoX + 10} y="80" width="6" height="10" fill={accentColor} />
            <rect x={torsoX + torsoW - 16} y="80" width="6" height="10" fill={accentColor} />
            <rect x={torsoX + 12} y="106" width={torsoW - 24} height="8" rx="1.5" fill="#27272a" />
          </>
        ) : jacketStyle === 'leather' ? (
          <>
            <rect x={80 - 9} y="81" width="18" height="56" rx="3" fill={character.shirtColor} />
            <line x1="71" y1="81" x2="71" y2="137" stroke="#09090b" strokeWidth="1.5" opacity="0.6" />
            <line x1="89" y1="81" x2="94" y2="136" stroke="#d4d4d8" strokeWidth="1.4" opacity="0.85" />
            <circle cx={torsoX + 8} cy="87" r="1.5" fill="#d4d4d8" />
            <circle cx={torsoX + torsoW - 8} cy="87" r="1.5" fill="#d4d4d8" />
          </>
        ) : jacketStyle === 'zipper' ? (
          <>
            <rect x={80 - 9} y="81" width="18" height="58" rx="2.5" fill={character.shirtColor} />
            <line x1="71" y1="81" x2="71" y2="138" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="2 1.5" />
            <line x1="89" y1="81" x2="89" y2="138" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="2 1.5" />
            <rect x="70" y="92" width="2.5" height="5" rx="0.8" fill={accentColor} />
            <rect x={torsoX + 3} y="132" width={torsoW - 6} height="4" rx="1.5" fill={character.jacketColor} stroke="#52525b" strokeWidth="0.6" />
          </>
        ) : jacketStyle === 'tank_top' ? null : (
          <>
            <rect x={80 - 11} y="81" width="22" height="58" rx="3" fill={character.shirtColor} />
            <line x1={80 - 11} y1="81" x2={80 - 11} y2="139" stroke="#09090b" strokeWidth="1.5" opacity="0.45" />
            <line x1={80 + 11} y1="81" x2={80 + 11} y2="139" stroke="#09090b" strokeWidth="1.5" opacity="0.45" />
            <rect x={torsoX + 2} y="132" width={torsoW - 4} height="4" rx="1.5" fill={accentColor} />
          </>
        )}

        {/* Chest Emblem */}
        {emblem === 'lm_crest' && (
          <g transform={`translate(${torsoX + torsoW - 14}, 93)`}>
            <polygon points="0,-5 5,-2 4,4 0,6 -4,4 -5,-2" fill="none" stroke={accentColor} strokeWidth="1.4" />
            <text x="0" y="2" textAnchor="middle" fontSize="4.5" fontWeight="bold" fill={accentColor}>
              LM
            </text>
          </g>
        )}
        {emblem === 'apex_wing' && (
          <g transform={`translate(${torsoX + torsoW - 14}, 93)`}>
            <polygon points="-5,0 5,-4 3,3 -4,3" fill="none" stroke={accentColor} strokeWidth="1.4" />
          </g>
        )}
        {emblem === 'drift_star' && (
          <g transform={`translate(${torsoX + torsoW - 14}, 93)`}>
            <polygon points="0,-5 1.5,-1.5 5,-1.5 2,1 3,5 0,2.5 -3,5 -2,1 -5,-1.5 -1.5,-1.5" fill={accentColor} />
          </g>
        )}
        {emblem === 'tactical_patch' && (
          <g transform={`translate(${torsoX + torsoW - 14}, 93)`}>
            <rect x="-5" y="-4" width="10" height="8" rx="1" fill="#09090b" stroke={accentColor} strokeWidth="1.2" />
            <line x1="-3" y1="-1" x2="3" y2="-1" stroke={accentColor} strokeWidth="1.3" />
          </g>
        )}

        {/* Belt Line */}
        <rect x={torsoX + 1} y="136" width={torsoW - 2} height="6" rx="2" fill="#09090b" />
        <rect x="75" y="136" width="10" height="6" rx="1" fill={accentColor} />

        {/* Head */}
        <circle cx="80" cy="52" r="22" fill={character.skinTone} />

        {/* Facial Hair (Beard, Mustache, Goatee, Stubble) */}
        {facialHair === 'stubble' && (
          <path
            d="M 60 54 Q 60 75 80 76 Q 100 75 100 54 L 94 58 Q 80 65 66 58 Z"
            fill={facialHairColor}
            fillOpacity="0.28"
          />
        )}
        {facialHair === 'goatee' && (
          <g fill={facialHairColor}>
            <path d="M 71 58 Q 80 55 89 58 Q 86 61 80 60 Q 74 61 71 58 Z" />
            <path d="M 73 66 Q 80 76 87 66 L 84 74 Q 80 77 76 74 Z" />
          </g>
        )}
        {facialHair === 'beard_mustache' && (
          <g fill={facialHairColor}>
            {/* Full Beard */}
            <path d="M 59 53 C 59 73, 101 73, 101 53 C 97 61, 91 66, 80 66 C 69 66, 63 61, 59 53 Z" />
            {/* Mustache */}
            <path d="M 69 57 Q 80 53 91 57 Q 86 61 80 59.5 Q 74 61 69 57 Z" />
          </g>
        )}

        {/* Facial Features (Eyes + Mouth) */}
        <circle cx="72" cy="50" r="2.2" fill="#18181b" />
        <circle cx="88" cy="50" r="2.2" fill="#18181b" />
        <path
          d="M 75 62 Q 80 64.5 85 62"
          stroke={facialHair === 'beard_mustache' ? '#e4e4e7' : '#523020'}
          strokeOpacity={facialHair === 'beard_mustache' ? 0.45 : 1}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />

        {/* Hair / Headgear Styles */}
        {character.hairStyle === 'short' && (
          <path
            d="M 58 49 C 58 29, 102 29, 102 49 C 96 40, 64 40, 58 49 Z"
            fill={character.hairColor}
          />
        )}
        {character.hairStyle === 'fade' && (
          <g>
            <path d="M 59 46 C 60 28, 100 28, 101 46 L 96 39 L 64 39 Z" fill={character.hairColor} />
            <rect x="64" y="29" width="32" height="10" rx="4" fill={character.hairColor} />
          </g>
        )}
        {character.hairStyle === 'medium' && (
          <path
            d="M 55 52 C 55 24, 105 24, 105 52 C 99 39, 91 37, 80 42 C 69 37, 61 39, 55 52 Z"
            fill={character.hairColor}
          />
        )}
        {character.hairStyle === 'elder' && (
          <g fill={character.hairColor}>
            {/* Receding crown & fuller gray sides */}
            <path d="M 63 36 C 68 28, 92 28, 97 36 C 90 34, 70 34, 63 36 Z" opacity="0.88" />
            <path d="M 57 52 C 57 38, 63 34, 66 36 C 63 42, 62 48, 60 54 Z" />
            <path d="M 103 52 C 103 38, 97 34, 94 36 C 97 42, 98 48, 100 54 Z" />
          </g>
        )}
        {character.hairStyle === 'long' && (
          <path
            d="M 57 50 C 57 26, 103 26, 103 50 C 94 38, 66 38, 57 50 Z"
            fill={character.hairColor}
          />
        )}
        {character.hairStyle === 'mohawk' && (
          <path d="M 72 37 L 75 14 L 85 14 L 88 37 Z" fill={character.hairColor} />
        )}
        {character.hairStyle === 'cap' && (
          <g>
            <path d="M 57 44 C 57 25, 103 25, 103 44 Z" fill={character.jacketColor} />
            <rect x="74" y="31" width="12" height="5" rx="1" fill={accentColor} />
            <rect x="55" y="40" width="56" height="6" rx="3" fill="#09090b" />
          </g>
        )}
        {character.hairStyle === 'helmet' && (
          <g>
            <circle cx="80" cy="50" r="25" fill={character.jacketColor} stroke="#09090b" strokeWidth="2" />
            <rect x="61" y="42" width="38" height="13" rx="4" fill={accentColor} opacity="0.85" />
            <rect x="66" y="61" width="28" height="10" rx="3" fill="#18181b" />
          </g>
        )}

        {/* Accessories */}
        {character.accessory === 'glasses' && character.hairStyle !== 'helmet' && (
          <g>
            <rect x="64" y="46" width="13" height="8" rx="2" fill="#09090b" stroke="#e4e4e7" strokeWidth="1.2" />
            <rect x="83" y="46" width="13" height="8" rx="2" fill="#09090b" stroke="#e4e4e7" strokeWidth="1.2" />
            <line x1="77" y1="49" x2="83" y2="49" stroke="#e4e4e7" strokeWidth="1.4" />
          </g>
        )}
        {character.accessory === 'visor' && character.hairStyle !== 'helmet' && (
          <rect x="62" y="45" width="36" height="9" rx="3" fill={accentColor} opacity="0.85" stroke="#e0f2fe" strokeWidth="1" />
        )}
        {character.accessory === 'mask' && character.hairStyle !== 'helmet' && (
          <path d="M 62 56 L 98 56 L 94 72 Q 80 77 66 72 Z" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
        )}
        {character.accessory === 'headset' && (
          <g>
            <rect x="53" y="43" width="7" height="16" rx="3" fill={accentColor} />
            <rect x="100" y="43" width="7" height="16" rx="3" fill={accentColor} />
            <path d="M 57 54 Q 65 65 77 64" stroke={accentColor} strokeWidth="2" fill="none" />
          </g>
        )}
      </g>
    </svg>
  );
};
