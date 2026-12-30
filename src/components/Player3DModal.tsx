import { useState } from 'react';
import { X, RotateCw, ChevronDown, ChevronUp, Coins, Trash2, ShoppingBag } from 'lucide-react';
import { Club, UTCard } from '../game/types';
import { RARITY_LABEL } from '../game/ut';
import { ClubCrest } from './ClubCrest';
import { Player3DAnim, Player3DCameraView, Player3DViewer } from './Player3DViewer';

interface Player3DModalProps {
  card: UTCard;
  club: Club;
  accentColor: string;
  onClose: () => void;
  actionLabel?: string;
  actionVariant?: 'buy' | 'sell' | 'info';
  actionDisabled?: boolean;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

const ANIM_OPTIONS: Array<[Player3DAnim, string]> = [
  ['idle', 'Parado'],
  ['walk', 'Caminhada'],
  ['celebrate', 'Comemoração'],
  ['juggle', 'Embaixadinha'],
];

const CAMERA_OPTIONS: Array<[Player3DCameraView, string]> = [
  ['full', 'Corpo'],
  ['portrait', 'Rosto'],
  ['boots', 'Chuteira'],
];

export function Player3DModal({
  card,
  club,
  accentColor,
  onClose,
  actionLabel,
  actionVariant = 'info',
  actionDisabled = false,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}: Player3DModalProps) {
  const [anim, setAnim] = useState<Player3DAnim>('idle');
  const [cameraView, setCameraView] = useState<Player3DCameraView>('full');
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  return (
    <div className="fixed inset-0 z-50 bg-[#05080C] flex flex-col">
      {/* Unobstructed Full-Viewport 3D Player Stage */}
      <div className="absolute inset-0">
        <Player3DViewer
          card={card}
          club={club}
          accentColor={accentColor}
          mode="showcase"
          anim={anim}
          cameraView={cameraView}
          interactive
          autoRotate={autoRotate}
        />
      </div>

      {/* Minimal Top-Left Spec Badge (no backdrop-blur over WebGL) */}
      <div className="relative z-20 p-5 flex items-start justify-between pointer-events-none">
        <div className="bg-[#0B0E11]/92 border border-white/15 px-4 py-3 flex items-center gap-4">
          <div className="text-center pr-3 border-r border-white/15">
            <div
              className="font-display text-4xl font-extrabold italic leading-none font-mono-num"
              style={{ color: accentColor }}
            >
              {card.ovr}
            </div>
            <div className="font-display text-xs font-bold tracking-wider text-white mt-0.5">
              {card.position}
            </div>
          </div>
          <ClubCrest club={club} size={38} />
          <div>
            <div className="text-[10px] font-display font-bold tracking-[0.2em] uppercase" style={{ color: accentColor }}>
              {RARITY_LABEL[card.rarity]} · #{card.number}
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold italic text-white leading-none mt-0.5">
              {card.name}
            </div>
            <div className="text-xs text-[#9BA6B5] mt-1 font-mono-num">
              {card.clubName} · {club.league}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0E11]/92 border border-white/25 text-xs font-bold text-white hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors"
        >
          <X size={16} /> Fechar
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (Three.js skill pattern: zero center occlusion) */}
      <div className="relative z-20 mt-auto flex flex-col items-center pb-5 px-4 pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 px-3 py-1 bg-[#0B0E11]/92 border border-white/20 text-[11px] font-semibold text-[#CBD5E1] hover:text-white"
        >
          {dockOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          {dockOpen ? 'Ocultar controles' : 'Mostrar controles'}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-4xl bg-[#0B0E11]/94 border border-white/15 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            {/* Animation pose selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {ANIM_OPTIONS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAnim(id)}
                  className={`px-3 py-1.5 text-xs font-bold border transition-colors ${
                    anim === id
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#141B24] text-[#CBD5E1] border-white/10 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                  autoRotate
                    ? 'border-[#C8FF00]/60 text-[#C8FF00] bg-[#182214]'
                    : 'border-white/10 text-[#9BA6B5] bg-[#141B24]'
                }`}
                title="Girar câmera automaticamente"
              >
                <RotateCw size={13} /> Giro 360°
              </button>
              <span className="mx-0.5 h-4 w-px bg-white/15" />
              {CAMERA_OPTIONS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCameraView(id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                    cameraView === id
                      ? 'border-white text-white bg-white/12'
                      : 'border-white/10 text-[#9BA6B5] bg-[#141B24] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Compact 6-stat strip */}
            <div className="flex items-center gap-3 font-mono-num text-xs">
              {[
                ['VEL', card.stats.vel],
                ['FIN', card.stats.fin],
                ['PAS', card.stats.pas],
                ['DRI', card.stats.dri],
                ['DEF', card.stats.def],
                ['FIS', card.stats.fis],
              ].map(([k, v]) => (
                <div key={String(k)} className="text-center">
                  <div className="text-[9px] text-[#8E9BAC]">{k}</div>
                  <div className="font-bold text-white">{v}</div>
                </div>
              ))}
            </div>

            {/* Optional contextual actions (buy / list / quick-sell) */}
            {(actionLabel || secondaryActionLabel) && (
              <div className="flex items-center gap-2">
                {secondaryActionLabel && onSecondaryAction && (
                  <button
                    type="button"
                    onClick={onSecondaryAction}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-display font-bold tracking-wide bg-[#2A1517] border border-[#F87171]/50 text-[#FCA5A5] hover:bg-[#3F1D20] transition-colors"
                  >
                    <Trash2 size={13} />
                    {secondaryActionLabel}
                  </button>
                )}
                {actionLabel && onAction && (
                  <button
                    type="button"
                    disabled={actionDisabled}
                    onClick={onAction}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-display font-extrabold tracking-wide transition-colors ${
                      actionDisabled
                        ? 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                        : actionVariant === 'sell'
                        ? 'bg-[#2A1517] border border-[#F87171]/50 text-[#FCA5A5] hover:bg-[#3F1D20]'
                        : 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                    }`}
                  >
                    {actionVariant === 'buy' ? (
                      <ShoppingBag size={14} />
                    ) : actionVariant === 'sell' ? (
                      <Trash2 size={14} />
                    ) : (
                      <Coins size={14} />
                    )}
                    {actionLabel}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
