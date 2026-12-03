import React from 'react';
import { CharacterProfileConfig } from '../types/game';

interface CharacterPreviewSvgProps {
  character: CharacterProfileConfig;
  className?: string;
}

export const CharacterPreviewSvg: React.FC<CharacterPreviewSvgProps> = ({
  character,
  className = 'w-44 h-60'
}) => {
  const widthFactor =
    character.build === 'slim' ? 0.88 : character.build === 'heavy' ? 1.14 : 1.0;

  const torsoW = 54 * widthFactor;
  const torsoX = 80 - torsoW / 2;
  const armW = 14 * widthFactor;
  const armLeftX = torsoX - armW - 3;
  const armRightX = torsoX + torsoW + 3;
  const legW = 19 * widthFactor;
  const legLeftX = 80 - legW - 3;
  const legRightX = 83;

  return (
    <svg
      viewBox="0 0 160 220"
      className={className}
      role="img"
      aria-label="Pré-visualização do personagem"
    >
      {/* Subtle Studio Backdrop Plate */}
      <defs>
        <radialGradient id="charStudioBg" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="100%" stopColor="#09090b" />
        </radialGradient>
      </defs>
      <rect width="160" height="220" rx="12" fill="url(#charStudioBg)" />
      <ellipse cx="80" cy="202" rx="44" ry="7" fill="#000000" opacity="0.55" />

      {/* Long Hair Behind Head */}
      {character.hairStyle === 'long' && (
        <rect
          x="56"
          y="36"
          width="48"
          height="46"
          rx="14"
          fill={character.hairColor}
        />
      )}

      {/* Neck */}
      <rect x="72" y="70" width="16" height="14" rx="4" fill={character.skinTone} />

      {/* Legs & Shoes */}
      <rect x={legLeftX} y="138" width={legW} height="52" rx="5" fill={character.pantsColor} />
      <rect x={legRightX} y="138" width={legW} height="52" rx="5" fill={character.pantsColor} />
      <rect x={legLeftX - 2} y="186" width={legW + 4} height="13" rx="4" fill={character.shoeColor} />
      <rect x={legRightX - 2} y="186" width={legW + 4} height="13" rx="4" fill={character.shoeColor} />

      {/* Arms (Jacket Sleeves + Hands) */}
      <rect x={armLeftX} y="82" width={armW} height="48" rx="6" fill={character.jacketColor} />
      <rect x={armRightX} y="82" width={armW} height="48" rx="6" fill={character.jacketColor} />
      <circle cx={armLeftX + armW / 2} cy="134" r="6" fill={character.skinTone} />
      <circle cx={armRightX + armW / 2} cy="134" r="6" fill={character.skinTone} />

      {/* Torso (Jacket + Inner Shirt V-Stripe) */}
      <rect x={torsoX} y="80" width={torsoW} height="62" rx="8" fill={character.jacketColor} />
      <rect x={80 - 11} y="81" width="22" height="58" rx="3" fill={character.shirtColor} />
      {/* Jacket Lapels */}
      <line x1={80 - 11} y1="81" x2={80 - 11} y2="139" stroke="#09090b" strokeWidth="1.5" opacity="0.45" />
      <line x1={80 + 11} y1="81" x2={80 + 11} y2="139" stroke="#09090b" strokeWidth="1.5" opacity="0.45" />

      {/* Belt Line */}
      <rect x={torsoX + 1} y="135" width={torsoW - 2} height="6" rx="2" fill="#09090b" />
      <rect x="75" y="135" width="10" height="6" rx="1" fill="#f59e0b" />

      {/* Head */}
      <circle cx="80" cy="52" r="22" fill={character.skinTone} />

      {/* Facial Features (Eyes + Mouth) */}
      <circle cx="72" cy="51" r="2.2" fill="#18181b" />
      <circle cx="88" cy="51" r="2.2" fill="#18181b" />
      <path d="M 74 62 Q 80 65 86 62" stroke="#523020" strokeWidth="1.8" fill="none" strokeLinecap="round" />

      {/* Hair / Headgear Styles */}
      {character.hairStyle === 'short' && (
        <path
          d="M 58 49 C 58 29, 102 29, 102 49 C 96 40, 64 40, 58 49 Z"
          fill={character.hairColor}
        />
      )}
      {character.hairStyle === 'fade' && (
        <g>
          <path
            d="M 59 46 C 60 28, 100 28, 101 46 L 96 39 L 64 39 Z"
            fill={character.hairColor}
          />
          <rect x="64" y="29" width="32" height="10" rx="4" fill={character.hairColor} />
        </g>
      )}
      {character.hairStyle === 'long' && (
        <path
          d="M 57 50 C 57 26, 103 26, 103 50 C 94 38, 66 38, 57 50 Z"
          fill={character.hairColor}
        />
      )}
      {character.hairStyle === 'mohawk' && (
        <path
          d="M 72 37 L 75 14 L 85 14 L 88 37 Z"
          fill={character.hairColor}
        />
      )}
      {character.hairStyle === 'cap' && (
        <g>
          <path d="M 57 44 C 57 25, 103 25, 103 44 Z" fill={character.jacketColor} />
          <rect x="55" y="40" width="56" height="6" rx="3" fill="#09090b" />
        </g>
      )}
      {character.hairStyle === 'helmet' && (
        <g>
          <circle cx="80" cy="50" r="25" fill={character.jacketColor} stroke="#09090b" strokeWidth="2" />
          <rect x="61" y="42" width="38" height="13" rx="4" fill="#0ea5e9" opacity="0.85" />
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
        <rect x="62" y="45" width="36" height="9" rx="3" fill="#38bdf8" opacity="0.85" stroke="#e0f2fe" strokeWidth="1" />
      )}
      {character.accessory === 'mask' && character.hairStyle !== 'helmet' && (
        <path d="M 62 56 L 98 56 L 94 72 Q 80 77 66 72 Z" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
      )}
      {character.accessory === 'headset' && (
        <g>
          <rect x="53" y="43" width="7" height="16" rx="3" fill="#f59e0b" />
          <rect x="100" y="43" width="7" height="16" rx="3" fill="#f59e0b" />
          <path d="M 57 54 Q 65 65 77 64" stroke="#f59e0b" strokeWidth="2" fill="none" />
        </g>
      )}
    </svg>
  );
};
