import React, { useMemo, useRef, useState } from 'react';
import {
  buildTwoOctaveKeys,
  type ChordNoteInfo,
  type ResolvedChord,
} from '../lib/musicTheory';

interface PianoKeyboardProps {
  baseOctave: number;
  chord: ResolvedChord;
  soundingMidis: Set<number>;
  compact?: boolean;
  onNoteDown: (midi: number, pointerId: number) => void;
  onNoteUp: (midi: number, pointerId: number) => void;
}

const WHITE_KEY_COUNT = 14;
const WHITE_KEY_WIDTH_PCT = 100 / WHITE_KEY_COUNT;
const BLACK_KEY_WIDTH_PCT = WHITE_KEY_WIDTH_PCT * 0.62;

export const PianoKeyboard: React.FC<PianoKeyboardProps> = ({
  baseOctave,
  chord,
  soundingMidis,
  compact = false,
  onNoteDown,
  onNoteUp,
}) => {
  const keys = useMemo(() => buildTwoOctaveKeys(baseOctave), [baseOctave]);
  const whiteKeys = useMemo(() => keys.filter((k) => !k.isBlack), [keys]);
  const blackKeys = useMemo(() => keys.filter((k) => k.isBlack), [keys]);

  // Map displayed MIDI -> ChordNoteInfo (preferring root if overlap ever occurs)
  const chordNoteByDisplayMidi = useMemo(() => {
    const map = new Map<number, ChordNoteInfo>();
    for (const note of chord.notes) {
      const existing = map.get(note.displayMidi);
      if (!existing || note.role === 'root') {
        map.set(note.displayMidi, note);
      }
    }
    return map;
  }, [chord]);

  // Track active manual pointers so multi-touch and fast taps never stick
  const pointerToMidiRef = useRef<Map<number, number>>(new Map());
  const [pressedMidis, setPressedMidis] = useState<Set<number>>(() => new Set());

  const syncPressedState = () => {
    setPressedMidis(new Set(pointerToMidiRef.current.values()));
  };

  const handleKeyPointerDown = (midi: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore environments without pointer capture
    }

    const prevMidi = pointerToMidiRef.current.get(e.pointerId);
    if (prevMidi !== undefined && prevMidi !== midi) {
      onNoteUp(prevMidi, e.pointerId);
    }

    pointerToMidiRef.current.set(e.pointerId, midi);
    syncPressedState();
    onNoteDown(midi, e.pointerId);
  };

  const handleKeyPointerEnd = (midi: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const activeMidi = pointerToMidiRef.current.get(e.pointerId);
    if (activeMidi === midi) {
      pointerToMidiRef.current.delete(e.pointerId);
      syncPressedState();
      onNoteUp(midi, e.pointerId);
    }
  };

  const hasUpWrap = chord.notes.some((n) => n.wrapDirection === 1);
  const hasDownWrap = chord.notes.some((n) => n.wrapDirection === -1);
  const wrapHint =
    hasUpWrap && hasDownWrap
      ? '↑↓ 옥타브 밖 음 포함'
      : hasUpWrap
        ? '↑ 위 옥타브 음'
        : hasDownWrap
          ? '↓ 아래 옥타브 음'
          : '터치해 단음 확인';

  return (
    <section
      aria-label="2옥타브 가상 피아노 건반"
      className={`flex flex-col rounded-2xl bg-[#16181c] border border-[#252830] ${
        compact ? 'h-full p-1.5 sm:p-2' : 'p-2.5 sm:p-3 lg:p-4'
      }`}
    >
      {/* Subtle compact legend */}
      <div
        className={`flex items-center justify-between px-1 text-[11px] text-[#8f95a1] shrink-0 ${
          compact ? 'pb-1' : 'pb-2'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 rounded-[3px] bg-[#e8a845]" aria-hidden="true" />
            근음 (1)
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 rounded-[3px] bg-[#45a9b8]" aria-hidden="true" />
            구성음
          </span>
        </div>
        <span className="font-mono tabular-nums text-[11px] text-[#7c828f] whitespace-nowrap">
          {wrapHint}
        </span>
      </div>

      {/* Piano bed */}
      <div
        className={`relative w-full rounded-xl bg-[#0b0c0e] p-[3px] overflow-hidden border border-[#23262e] ${
          compact
            ? 'flex-1 min-h-[96px]'
            : 'h-[clamp(124px,21dvh,176px)] lg:h-[208px]'
        }`}
      >
        <div className="relative w-full h-full">
          {/* White keys */}
          <div className="flex w-full h-full gap-[2px]">
            {whiteKeys.map((keyDef) => {
              const chordNote = chordNoteByDisplayMidi.get(keyDef.midi);
              const isManual = pressedMidis.has(keyDef.midi);
              const isChordSounding =
                chordNote !== undefined && soundingMidis.has(chordNote.midi);
              const isSounding = isManual || isChordSounding;

              let keySurface =
                'bg-[#f0ede6] hover:bg-[#faf8f4] text-[#4e5259] shadow-[inset_0_-4px_0_rgba(0,0,0,0.14)]';
              if (chordNote?.role === 'root') {
                keySurface = isSounding
                  ? 'bg-[#f7be5e] text-[#17120a] shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)]'
                  : 'bg-[#e8a845] text-[#17120a] shadow-[inset_0_-4px_0_rgba(120,76,12,0.42)]';
              } else if (chordNote?.role === 'guide') {
                keySurface = isSounding
                  ? 'bg-[#6ed0de] text-[#071619] shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]'
                  : 'bg-[#45a9b8] text-[#071619] shadow-[inset_0_-4px_0_rgba(18,74,84,0.45)]';
              } else if (chordNote?.role === 'tone') {
                keySurface = isSounding
                  ? 'bg-[#94c9d3] text-[#09181b] shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]'
                  : 'bg-[#6fa2ac] text-[#09181b] shadow-[inset_0_-4px_0_rgba(24,62,70,0.4)]';
              } else if (isManual) {
                keySurface = 'bg-[#d8d3c9] text-[#22252a] shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]';
              }

              const isC = keyDef.pc === 0;

              return (
                <button
                  key={keyDef.midi}
                  type="button"
                  data-sounding={isSounding ? 'true' : 'false'}
                  onPointerDown={handleKeyPointerDown(keyDef.midi)}
                  onPointerUp={handleKeyPointerEnd(keyDef.midi)}
                  onPointerCancel={handleKeyPointerEnd(keyDef.midi)}
                  onPointerLeave={handleKeyPointerEnd(keyDef.midi)}
                  aria-label={`${keyDef.label}${chordNote ? ` (${chordNote.degree})` : ''}`}
                  className={`piano-key-white relative flex-1 h-full rounded-b-[7px] rounded-t-[2px] flex flex-col items-center justify-end pb-1.5 sm:pb-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#e8a845] cursor-pointer ${keySurface}`}
                >
                  {chordNote && (
                    <span className="font-mono text-[10px] sm:text-[11px] font-semibold leading-none mb-0.5 tabular-nums">
                      {chordNote.degree}
                      {chordNote.wrapDirection === 1
                        ? '↑'
                        : chordNote.wrapDirection === -1
                          ? '↓'
                          : ''}
                    </span>
                  )}
                  <span
                    className={`font-mono text-[9px] sm:text-[10px] leading-none tabular-nums ${
                      chordNote
                        ? 'font-semibold opacity-90'
                        : isC
                          ? 'font-semibold text-[#6b6f78]'
                          : 'opacity-0 sm:opacity-60'
                    }`}
                  >
                    {chordNote ? chordNote.name : isC ? `C${keyDef.octave}` : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Black keys overlay */}
          {blackKeys.map((keyDef) => {
            const chordNote = chordNoteByDisplayMidi.get(keyDef.midi);
            const isManual = pressedMidis.has(keyDef.midi);
            const isChordSounding =
              chordNote !== undefined && soundingMidis.has(chordNote.midi);
            const isSounding = isManual || isChordSounding;

            // Position black key centered directly over the boundary between whiteIndex and whiteIndex+1
            const leftPct = (keyDef.whiteIndex + 1) * WHITE_KEY_WIDTH_PCT - BLACK_KEY_WIDTH_PCT / 2;

            let keySurface =
              'bg-gradient-to-b from-[#2b2f37] to-[#17191d] border-[#0c0d10] text-[#b4bac4] shadow-[0_3px_6px_rgba(0,0,0,0.45),inset_0_-3px_0_rgba(255,255,255,0.06)]';
            if (chordNote?.role === 'root') {
              keySurface = isSounding
                ? 'bg-gradient-to-b from-[#f8c468] to-[#df9b32] border-[#66410b] text-[#17120a] shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                : 'bg-gradient-to-b from-[#e8a845] to-[#c98827] border-[#4f3208] text-[#17120a] shadow-[0_3px_6px_rgba(0,0,0,0.5),inset_0_-3px_0_rgba(0,0,0,0.18)]';
            } else if (chordNote?.role === 'guide') {
              keySurface = isSounding
                ? 'bg-gradient-to-b from-[#74d3e0] to-[#41a6b5] border-[#11424a] text-[#071619] shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                : 'bg-gradient-to-b from-[#49aec0] to-[#2e8694] border-[#0f3940] text-[#071619] shadow-[0_3px_6px_rgba(0,0,0,0.5),inset_0_-3px_0_rgba(0,0,0,0.2)]';
            } else if (chordNote?.role === 'tone') {
              keySurface = isSounding
                ? 'bg-gradient-to-b from-[#9ad0da] to-[#68a3ae] border-[#193b42] text-[#08171a] shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                : 'bg-gradient-to-b from-[#6ea4ae] to-[#4d7d87] border-[#17353c] text-[#08171a] shadow-[0_3px_6px_rgba(0,0,0,0.5),inset_0_-3px_0_rgba(0,0,0,0.2)]';
            } else if (isManual) {
              keySurface =
                'bg-gradient-to-b from-[#3d424d] to-[#252830] border-[#0c0d10] text-[#f0ede6] shadow-[0_1px_2px_rgba(0,0,0,0.45)]';
            }

            return (
              <button
                key={keyDef.midi}
                type="button"
                data-sounding={isSounding ? 'true' : 'false'}
                onPointerDown={handleKeyPointerDown(keyDef.midi)}
                onPointerUp={handleKeyPointerEnd(keyDef.midi)}
                onPointerCancel={handleKeyPointerEnd(keyDef.midi)}
                onPointerLeave={handleKeyPointerEnd(keyDef.midi)}
                aria-label={`${keyDef.label}${keyDef.octave}${chordNote ? ` (${chordNote.degree})` : ''}`}
                style={{
                  left: `${leftPct}%`,
                  width: `${BLACK_KEY_WIDTH_PCT}%`,
                }}
                className={`piano-key-black absolute top-0 z-10 h-[61%] rounded-b-[6px] rounded-t-[1px] border flex flex-col items-center justify-end pb-1.5 sm:pb-2 focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer ${keySurface}`}
              >
                {chordNote && (
                  <span className="font-mono text-[9px] sm:text-[10px] font-semibold leading-none tabular-nums">
                    {chordNote.degree}
                    {chordNote.wrapDirection === 1
                      ? '↑'
                      : chordNote.wrapDirection === -1
                        ? '↓'
                        : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
