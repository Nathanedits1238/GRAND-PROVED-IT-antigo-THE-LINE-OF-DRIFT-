import React, { useState } from 'react';
import { ArrowLeft, Check, Wrench, Palette, Zap } from 'lucide-react';
import { Vehicle, PlayerProfile } from '../types/game';

interface GarageScreenProps {
  vehicles: Vehicle[];
  profile: PlayerProfile;
  onBack: () => void;
  onSelectCar: (carId: string) => void;
  onUnlockCar: (carId: string) => void;
  onUpgradeCar: (carId: string, upgradeType: 'engine' | 'handling' | 'nitro' | 'armor') => void;
  onUpdateColors: (carId: string, color: string, neonColor: string, neonEnabled: boolean) => void;
}

const COLOR_OPTIONS = ['#E5A93C', '#991B1B', '#3F3F46', '#1E3A5F', '#14532D', '#D97706', '#09090B', '#E4E4E7'];
const NEON_OPTIONS = ['#E5A93C', '#FFFFFF', '#D4D4D8', '#38BDF8', '#EF4444', '#10B981'];

export const GarageScreen: React.FC<GarageScreenProps> = ({
  vehicles,
  profile,
  onBack,
  onSelectCar,
  onUnlockCar,
  onUpgradeCar,
  onUpdateColors
}) => {
  const [selectedTabCarId, setSelectedTabCarId] = useState(profile.selectedCarId);
  const activeCar = vehicles.find((v) => v.id === selectedTabCarId) || vehicles[0];

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              Garagem & Customização
            </h1>
            <p className="text-xs text-zinc-400">Veículos de alto desempenho · Pintura · Mecânica</p>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 px-4 py-1.5 rounded-lg text-right">
          <span className="text-[10px] text-zinc-500 block font-bold uppercase tracking-wider">Caixa</span>
          <span className="text-sm font-mono font-bold text-amber-400 tabular-nums">
            ${profile.cash.toLocaleString()}
          </span>
        </div>
      </header>

      <div className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-3 gap-6 my-6">
        {/* Car Selection Sidebar */}
        <div className="flex flex-col gap-2.5">
          <h2 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Frota Disponível</h2>
          {vehicles.map((car) => {
            const isEquipped = car.id === profile.selectedCarId;
            const isViewing = car.id === selectedTabCarId;
            return (
              <button
                key={car.id}
                onClick={() => setSelectedTabCarId(car.id)}
                className={`p-3.5 rounded-lg border text-left transition flex items-center justify-between ${
                  isViewing
                    ? 'bg-zinc-900 border-amber-500'
                    : 'bg-zinc-950 border-zinc-800 hover:border-zinc-600'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-zinc-100">{car.name}</span>
                    {isEquipped && (
                      <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">
                        · EQUIPADO
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-zinc-400 capitalize font-mono tabular-nums">
                    {car.category} · {car.topSpeed} km/h
                  </span>
                </div>

                <div
                  className="w-4 h-4 rounded-sm border border-zinc-700 shrink-0"
                  style={{ backgroundColor: car.color }}
                />
              </button>
            );
          })}
        </div>

        {/* Selected Car Details & Customizer */}
        <div className="md:col-span-2 flex flex-col gap-5">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
                  {activeCar.category} Spec
                </span>
                <h2 className="font-display text-3xl font-bold uppercase text-zinc-50 mt-0.5">
                  {activeCar.name}
                </h2>
              </div>

              {activeCar.unlocked ? (
                activeCar.id === profile.selectedCarId ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-zinc-950 px-3 py-1.5 rounded-lg border border-amber-500/50">
                    <Check className="w-4 h-4" /> SELECIONADO
                  </span>
                ) : (
                  <button
                    onClick={() => onSelectCar(activeCar.id)}
                    className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs px-4 py-2 rounded-lg transition"
                  >
                    Selecionar Carro
                  </button>
                )
              ) : (
                <button
                  onClick={() => onUnlockCar(activeCar.id)}
                  disabled={profile.cash < activeCar.price}
                  className={`font-bold text-xs px-5 py-2.5 rounded-lg transition font-mono tabular-nums ${
                    profile.cash >= activeCar.price
                      ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  Comprar · ${activeCar.price.toLocaleString()}
                </button>
              )}
            </div>

            {/* Performance Specs */}
            <div className="grid grid-cols-3 gap-3 my-5">
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Velocidade Máx</span>
                <span className="text-base font-mono font-bold text-zinc-100 tabular-nums">
                  {activeCar.topSpeed} KM/H
                </span>
              </div>
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Aceleração</span>
                <span className="text-base font-mono font-bold text-zinc-100 tabular-nums">
                  {activeCar.acceleration}%
                </span>
              </div>
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Handling</span>
                <span className="text-base font-mono font-bold text-amber-400 tabular-nums">
                  {activeCar.handling}%
                </span>
              </div>
            </div>

            {/* Paint & Underglow Customizer */}
            {activeCar.unlocked && (
              <div className="flex flex-col gap-4 pt-4 border-t border-zinc-800">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Palette className="w-4 h-4 text-amber-400" /> Pintura do Chassi
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      onClick={() => onUpdateColors(activeCar.id, c, activeCar.neonColor, activeCar.neonEnabled)}
                      className={`w-8 h-8 rounded-md border-2 transition ${
                        activeCar.color === c ? 'border-amber-400 scale-105' : 'border-zinc-700'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" /> Iluminação Sob Chassi
                  </h3>
                  <button
                    onClick={() =>
                      onUpdateColors(activeCar.id, activeCar.color, activeCar.neonColor, !activeCar.neonEnabled)
                    }
                    className={`text-xs font-bold px-3 py-1 rounded-md border transition ${
                      activeCar.neonEnabled
                        ? 'bg-zinc-950 text-amber-400 border-amber-500'
                        : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                    }`}
                  >
                    {activeCar.neonEnabled ? 'LIGADO' : 'DESLIGADO'}
                  </button>
                </div>

                {activeCar.neonEnabled && (
                  <div className="flex flex-wrap gap-2.5">
                    {NEON_OPTIONS.map((nc) => (
                      <button
                        key={nc}
                        onClick={() => onUpdateColors(activeCar.id, activeCar.color, nc, true)}
                        className={`w-7 h-7 rounded-md border-2 transition ${
                          activeCar.neonColor === nc ? 'border-amber-400 scale-105' : 'border-zinc-800'
                        }`}
                        style={{ backgroundColor: nc }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Performance Upgrades Section */}
            {activeCar.unlocked && (
              <div className="flex flex-col gap-3 mt-6 pt-4 border-t border-zinc-800">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-400" /> Melhorias Mecânicas
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">Motor Turbo</span>
                      <span className="text-[10px] font-mono text-amber-400 tabular-nums">
                        Nível {activeCar.levelEngine} / 5
                      </span>
                    </div>
                    {activeCar.levelEngine < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'engine')}
                        disabled={profile.cash < activeCar.levelEngine * 8000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelEngine * 8000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-amber-400">MÁX</span>
                    )}
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">Suspensão Drift</span>
                      <span className="text-[10px] font-mono text-amber-400 tabular-nums">
                        Nível {activeCar.levelHandling} / 5
                      </span>
                    </div>
                    {activeCar.levelHandling < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'handling')}
                        disabled={profile.cash < activeCar.levelHandling * 6000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelHandling * 6000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-amber-400">MÁX</span>
                    )}
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">Kit Nitro (NOS)</span>
                      <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                        Nível {activeCar.levelNitro} / 5
                      </span>
                    </div>
                    {activeCar.levelNitro < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'nitro')}
                        disabled={profile.cash < activeCar.levelNitro * 7000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelNitro * 7000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-amber-400">MÁX</span>
                    )}
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">Blindagem Chassi</span>
                      <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                        Nível {activeCar.levelArmor} / 5
                      </span>
                    </div>
                    {activeCar.levelArmor < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'armor')}
                        disabled={profile.cash < activeCar.levelArmor * 9000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelArmor * 9000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-amber-400">MÁX</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
