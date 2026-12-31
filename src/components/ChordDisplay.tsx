import React from 'react';
import { Volume2 } from 'lucide-react';
import type { ResolvedChord } from '../lib/musicTheory';

interface ChordDisplayProps {
  chord: ResolvedChord;
  playTriggerId: number;
  soundingMidis: Set<number>;
  lastSingleNote: string | null;
  onReplay: () => void;
}

export const ChordDisplay: React.FC<ChordDisplayProps> = ({
  chord,
  playTriggerId,
  soundingMidis,
  lastSingleNote,
  onReplay,
}) => {
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onReplay();
  };

  return (
    <section
      aria-label="현재 코드 정보"
      className="relative flex flex-col justify-between rounded-2xl bg-[#16181c] border border-[#252830] px-4 py-3.5 sm:px-6 sm:py-5 lg:px-8 lg:py-6"
    >
      {/* Top quiet metadata row */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#9ca2ad]">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="font-medium text-[#c9cdd4] whitespace-nowrap">{chord.quality.koreanName}</span>
          <span aria-hidden="true" className="text-[#4a505b]">·</span>
          <span className="font-mono tabular-nums whitespace-nowrap">
            {chord.rootName}
            {chord.rootOctave}
          </span>
          {chord.transpose !== 0 && (
            <>
              <span aria-hidden="true" className="text-[#4a505b]">·</span>
              <span className="font-mono tabular-nums text-[#5bc0ce] whitespace-nowrap">
                이조 {chord.transpose > 0 ? `+${chord.transpose}` : chord.transpose} ({chord.baseSymbol})
              </span>
            </>
          )}
          {lastSingleNote && (
            <>
              <span aria-hidden="true" className="text-[#4a505b]">·</span>
              <span className="font-mono tabular-nums text-[#e8a845] whitespace-nowrap">
                단음 {lastSingleNote}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onPointerDown={handlePointerDown}
          aria-label="코드 다시 듣기"
          className="pad-btn flex items-center justify-center gap-1.5 min-h-[36px] px-2.5 -my-1 -mr-1 rounded-lg text-xs font-medium text-[#b5bac4] hover:text-[#f2f0ec] hover:bg-[#22252c] focus-visible:outline-2 focus-visible:outline-[#e8a845]"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span className="whitespace-nowrap">울리기</span>
        </button>
      </div>

      {/* Main chord symbol — tapping directly replays the chord */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        className="group w-full flex flex-col items-center justify-center py-2.5 sm:py-3.5 lg:py-4 rounded-xl focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer"
        aria-label={`${chord.symbol} 코드 재생`}
      >
        <div
          key={playTriggerId}
          className={`flex items-baseline justify-center font-display tracking-tight text-[#f6f3ee] leading-none ${
            playTriggerId > 0 ? 'animate-readout' : ''
          }`}
        >
          <span className="text-[clamp(3.25rem,13vw,4.75rem)] lg:text-[5.5rem] font-semibold">
            {chord.rootLetter}
          </span>
          {chord.accidental !== 0 && (
            <span className="text-[clamp(2rem,8vw,2.9rem)] lg:text-[3.4rem] font-medium text-[#e8a845] -ml-0.5 mr-0.5 -translate-y-[0.18em]">
              {chord.accidental === 1 ? '♯' : '♭'}
            </span>
          )}
          {chord.quality.symbolSuffix && (
            <span className="text-[clamp(2rem,7.8vw,3rem)] lg:text-[3.4rem] font-normal text-[#cfd3da] ml-0.5">
              {chord.quality.symbolSuffix}
            </span>
          )}
        </div>
      </button>

      {/* Bottom chord tones & interval formula */}
      <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#22252d]">
        <div className="flex flex-col items-center text-center min-w-0">
          <span className="text-[11px] font-medium text-[#8b919d] mb-1">구성음</span>
          <div className="flex items-center justify-center flex-wrap gap-x-1.5 gap-y-0.5 font-mono tabular-nums text-[15px] sm:text-base lg:text-lg font-medium">
            {chord.notes.map((note, idx) => {
              const isSounding = soundingMidis.has(note.midi);
              const colorClass =
                note.role === 'root'
                  ? isSounding
                    ? 'text-[#ffca70]'
                    : 'text-[#e8a845]'
                  : isSounding
                    ? 'text-[#89e0ec]'
                    : 'text-[#f2f0ec]';

              return (
                <React.Fragment key={`${note.midi}-${idx}`}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#4b515c] font-normal">
                      -
                    </span>
                  )}
                  <span
                    className={`transition-colors duration-100 whitespace-nowrap ${colorClass}`}
                  >
                    {note.name}
                  </span>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center text-center min-w-0 border-l border-[#22252d] pl-3">
          <span className="text-[11px] font-medium text-[#8b919d] mb-1">음정 공식</span>
          <div className="flex items-center justify-center flex-wrap gap-x-1.5 gap-y-0.5 font-mono tabular-nums text-[15px] sm:text-base lg:text-lg font-medium">
            {chord.notes.map((note, idx) => {
              const isSounding = soundingMidis.has(note.midi);
              const colorClass =
                note.role === 'root'
                  ? isSounding
                    ? 'text-[#ffca70]'
                    : 'text-[#e8a845]'
                  : isSounding
                    ? 'text-[#89e0ec]'
                    : 'text-[#9cb8bf]';

              return (
                <React.Fragment key={`deg-${note.midi}-${idx}`}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#4b515c] font-normal">
                      -
                    </span>
                  )}
                  <span
                    className={`transition-colors duration-100 whitespace-nowrap ${colorClass}`}
                  >
                    {note.degree}
                  </span>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
