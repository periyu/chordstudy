import React from 'react';
import { Minus, Play, Plus } from 'lucide-react';
import {
  CHORD_QUALITIES,
  DEFAULT_OCTAVE,
  MAX_TRANSPOSE,
  MIN_TRANSPOSE,
  NATURAL_ROOTS,
  type Accidental,
  type ChordQualityId,
  type NaturalNote,
  type PlayMode,
} from '../lib/musicTheory';

interface ControlDeckProps {
  rootLetter: NaturalNote;
  accidental: Accidental;
  rootOctaveOffset: 0 | 1;
  qualityId: ChordQualityId;
  playMode: PlayMode;
  transpose: number;
  pressedId: string | null;
  onSelectRoot: (letter: NaturalNote, octaveOffset: 0 | 1) => void;
  onToggleAccidental: (target: -1 | 1) => void;
  onSelectQuality: (quality: ChordQualityId) => void;
  onChangePlayMode: (mode: PlayMode) => void;
  onShiftTranspose: (delta: -1 | 1) => void;
  onResetTranspose: () => void;
  onReplay: () => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  rootLetter,
  accidental,
  rootOctaveOffset,
  qualityId,
  playMode,
  transpose,
  pressedId,
  onSelectRoot,
  onToggleAccidental,
  onSelectQuality,
  onChangePlayMode,
  onShiftTranspose,
  onResetTranspose,
  onReplay,
}) => {
  const preventAndCall = (fn: () => void) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    fn();
  };

  const canTransposeDown = transpose > MIN_TRANSPOSE;
  const canTransposeUp = transpose < MAX_TRANSPOSE;

  const renderRootRow = (offset: 0 | 1) => {
    const octaveNum = DEFAULT_OCTAVE + offset;
    const isUpper = offset === 1;

    return (
      <div
        className="grid grid-cols-7 gap-1.5 sm:gap-2"
        role="group"
        aria-label={`근음 선택 (${octaveNum}옥타브)`}
      >
        {NATURAL_ROOTS.map((spec) => {
          const isSelected = rootLetter === spec.letter && rootOctaveOffset === offset;
          return (
            <button
              key={`${spec.letter}-${offset}`}
              type="button"
              data-pressed={pressedId === `root-${spec.letter}-${offset}` ? 'true' : 'false'}
              onPointerDown={preventAndCall(() => onSelectRoot(spec.letter, offset))}
              aria-pressed={isSelected}
              aria-label={`${spec.letter}${octaveNum} 근음`}
              className={`pad-btn h-[clamp(42px,5.8vh,54px)] rounded-xl font-display flex items-baseline justify-center pt-[1px] gap-[1px] border focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer ${
                isSelected
                  ? 'bg-[#e8a845] border-[#f5c270] text-[#17120a] shadow-[inset_0_-2px_0_rgba(120,76,12,0.35),0_2px_12px_rgba(232,168,69,0.22)]'
                  : isUpper
                    ? 'bg-[#23262e] border-[#313640] text-[#f2f0ec] hover:bg-[#2a2e38] shadow-[inset_0_-2px_0_rgba(0,0,0,0.32)]'
                    : 'bg-[#1b1d23] border-[#292d36] text-[#dde0e6] hover:bg-[#232730] shadow-[inset_0_-2px_0_rgba(0,0,0,0.4)]'
              }`}
            >
              <span className="text-[16px] sm:text-lg font-semibold leading-none self-center">
                {spec.letter}
              </span>
              <span
                className={`font-mono text-[9px] sm:text-[10px] font-medium leading-none self-center translate-y-[3px] tabular-nums ${
                  isSelected ? 'text-[#3b290a]' : isUpper ? 'text-[#8c93a1]' : 'text-[#6c7380]'
                }`}
              >
                {octaveNum}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <section
      aria-label="코드 조작부"
      className="flex flex-col gap-2.5 sm:gap-3 lg:grid lg:grid-cols-12 lg:gap-4"
    >
      {/* Root & Accidental Panel (2 Octave Rows replacing Octave +/- buttons) */}
      <div className="flex flex-col gap-1.5 sm:gap-2 rounded-2xl bg-[#16181c] border border-[#252830] p-3 sm:p-4 lg:col-span-6 lg:justify-between">
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-xs font-medium text-[#b8bec8]">근음</h2>
            <span className="text-[11px] text-[#737986] font-mono tabular-nums whitespace-nowrap">
              C4–B4 · C3–B3
            </span>
          </div>

          {/* Sharp / Flat accidental toggle buttons */}
          <div className="flex items-center gap-1.5" role="group" aria-label="임시표 선택">
            <button
              type="button"
              data-pressed={pressedId === 'acc-flat' ? 'true' : 'false'}
              onPointerDown={preventAndCall(() => onToggleAccidental(-1))}
              aria-pressed={accidental === -1}
              aria-label="플랫 (반음 내림)"
              className={`pad-btn min-w-[50px] min-h-[38px] sm:min-h-[42px] px-3 rounded-xl font-display text-lg font-medium flex items-center justify-center border focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer ${
                accidental === -1
                  ? 'bg-[#e8a845] border-[#f4be66] text-[#17120a] shadow-[0_2px_10px_rgba(232,168,69,0.28)]'
                  : 'bg-[#202329] border-[#2e323b] text-[#d6dae2] hover:bg-[#272b33]'
              }`}
            >
              ♭
            </button>
            <button
              type="button"
              data-pressed={pressedId === 'acc-sharp' ? 'true' : 'false'}
              onPointerDown={preventAndCall(() => onToggleAccidental(1))}
              aria-pressed={accidental === 1}
              aria-label="샤프 (반음 올림)"
              className={`pad-btn min-w-[50px] min-h-[38px] sm:min-h-[42px] px-3 rounded-xl font-display text-lg font-medium flex items-center justify-center border focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer ${
                accidental === 1
                  ? 'bg-[#e8a845] border-[#f4be66] text-[#17120a] shadow-[0_2px_10px_rgba(232,168,69,0.28)]'
                  : 'bg-[#202329] border-[#2e323b] text-[#d6dae2] hover:bg-[#272b33]'
              }`}
            >
              ♯
            </button>
          </div>
        </div>

        {/* Upper Octave Root Row (C4–B4) */}
        {renderRootRow(1)}
        {/* Lower Octave Root Row (C3–B3) */}
        {renderRootRow(0)}
      </div>

      {/* Quality & Extension 4x3 Grid */}
      <div className="flex flex-col gap-2 rounded-2xl bg-[#16181c] border border-[#252830] p-3 sm:p-4 lg:col-span-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-medium text-[#b8bec8]">코드 변형</h2>
          <span className="text-[11px] text-[#6d737f] font-mono hidden lg:inline">
            1–9 · 0 · - · =
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2" role="group" aria-label="코드 퀄리티 선택">
          {CHORD_QUALITIES.map((q) => {
            const isSelected = qualityId === q.id;
            return (
              <button
                key={q.id}
                type="button"
                data-pressed={pressedId === `qual-${q.id}` ? 'true' : 'false'}
                onPointerDown={preventAndCall(() => onSelectQuality(q.id))}
                aria-pressed={isSelected}
                aria-label={`${q.buttonLabel} (${q.koreanName})`}
                className={`pad-btn relative h-[clamp(42px,5.6vh,54px)] rounded-xl font-display text-[14px] sm:text-[15px] font-medium flex items-center justify-center border focus-visible:outline-2 focus-visible:outline-[#45a9b8] cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#213a40] border-[#45a9b8] text-[#dff6fa] shadow-[inset_0_-2px_0_rgba(14,52,58,0.5),0_2px_10px_rgba(69,169,184,0.18)]'
                    : 'bg-[#1f2228] border-[#2c3039] text-[#d9dce3] hover:bg-[#262a32] shadow-[inset_0_-2px_0_rgba(0,0,0,0.35)]'
                }`}
              >
                <span>{q.buttonLabel}</span>
                <span
                  className={`hidden lg:inline absolute top-1 right-1.5 font-mono text-[10px] leading-none ${
                    isSelected ? 'text-[#7fd3df]' : 'text-[#5b616e]'
                  }`}
                >
                  {q.shortcutKey}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Single-row Aux Transport Bar: Playback mode + Transpose + Replay */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#16181c] border border-[#252830] px-2.5 py-2 sm:px-3.5 sm:py-2.5 lg:col-span-12">
        {/* Playback mode segmented toggle */}
        <div
          role="group"
          aria-label="연주 방식"
          className="flex items-center p-0.5 sm:p-1 rounded-xl bg-[#0f1114] border border-[#23262e] shrink-0"
        >
          <button
            type="button"
            data-pressed={pressedId === 'mode-chord' ? 'true' : 'false'}
            onPointerDown={preventAndCall(() => onChangePlayMode('chord'))}
            aria-pressed={playMode === 'chord'}
            className={`pad-btn min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer ${
              playMode === 'chord'
                ? 'bg-[#282c35] text-[#f4f1ec] shadow-sm'
                : 'text-[#878d99] hover:text-[#cbd0d9]'
            }`}
          >
            화음
          </button>
          <button
            type="button"
            data-pressed={pressedId === 'mode-arp' ? 'true' : 'false'}
            onPointerDown={preventAndCall(() => onChangePlayMode('arp'))}
            aria-pressed={playMode === 'arp'}
            className={`pad-btn min-h-[38px] sm:min-h-[40px] px-2 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer ${
              playMode === 'arp'
                ? 'bg-[#282c35] text-[#f4f1ec] shadow-sm'
                : 'text-[#878d99] hover:text-[#cbd0d9]'
            }`}
          >
            아르페지오
          </button>
        </div>

        {/* Transpose control */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-medium text-[#8b919d] hidden sm:inline whitespace-nowrap">
            트랜스포즈
          </span>
          <div
            role="group"
            aria-label="트랜스포즈 조절"
            className="flex items-center gap-0.5 sm:gap-1 rounded-xl bg-[#0f1114] border border-[#23262e] p-0.5 sm:p-1"
          >
            <button
              type="button"
              disabled={!canTransposeDown}
              data-pressed={pressedId === 'trans-down' ? 'true' : 'false'}
              onPointerDown={preventAndCall(() => {
                if (canTransposeDown) onShiftTranspose(-1);
              })}
              aria-label="반음 내리기"
              className={`pad-btn min-w-[34px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-lg flex items-center justify-center ${
                canTransposeDown
                  ? 'bg-[#1f2228] text-[#e6e8ec] hover:bg-[#2a2e37] cursor-pointer'
                  : 'bg-transparent text-[#4b505a] cursor-not-allowed'
              }`}
            >
              <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              data-pressed={pressedId === 'trans-reset' ? 'true' : 'false'}
              onPointerDown={preventAndCall(onResetTranspose)}
              aria-label={`트랜스포즈 ${transpose > 0 ? `+${transpose}` : transpose} 반음 (터치하여 0으로 초기화)`}
              className={`pad-btn flex flex-col items-center justify-center px-1.5 min-w-[42px] sm:min-w-[52px] min-h-[38px] sm:min-h-[40px] rounded-lg cursor-pointer transition-colors ${
                transpose !== 0
                  ? 'bg-[#1b3035] text-[#7ed6e2] hover:bg-[#213a40]'
                  : 'text-[#cfd3da] hover:bg-[#1a1d22]'
              }`}
            >
              <span className="text-[9px] leading-none mb-0.5 opacity-70 sm:hidden whitespace-nowrap">
                이조
              </span>
              <span className="font-mono tabular-nums text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap">
                {transpose > 0 ? `+${transpose}` : transpose}
              </span>
            </button>

            <button
              type="button"
              disabled={!canTransposeUp}
              data-pressed={pressedId === 'trans-up' ? 'true' : 'false'}
              onPointerDown={preventAndCall(() => {
                if (canTransposeUp) onShiftTranspose(1);
              })}
              aria-label="반음 올리기"
              className={`pad-btn min-w-[34px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-lg flex items-center justify-center ${
                canTransposeUp
                  ? 'bg-[#1f2228] text-[#e6e8ec] hover:bg-[#2a2e37] cursor-pointer'
                  : 'bg-transparent text-[#4b505a] cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Replay button */}
        <button
          type="button"
          data-pressed={pressedId === 'replay' ? 'true' : 'false'}
          onPointerDown={preventAndCall(onReplay)}
          aria-label="현재 코드 재생"
          className="pad-btn min-w-[42px] min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-3.5 rounded-xl bg-[#e8a845] hover:bg-[#f0b455] text-[#17120a] flex items-center justify-center gap-1.5 text-xs font-semibold shadow-[0_2px_10px_rgba(232,168,69,0.22)] focus-visible:outline-2 focus-visible:outline-[#f7cb7e] shrink-0 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span className="hidden sm:inline">재생</span>
        </button>
      </div>
    </section>
  );
};
