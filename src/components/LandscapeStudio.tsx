import React from 'react';
import { Keyboard, Minus, Play, Plus, RotateCcw } from 'lucide-react';
import { PianoKeyboard } from './PianoKeyboard';
import { VoiceSelector } from './VoiceSelector';
import { type VoiceId } from '../lib/audioEngine';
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
  type ResolvedChord,
} from '../lib/musicTheory';

interface LandscapeStudioProps {
  chord: ResolvedChord;
  playTriggerId: number;
  soundingMidis: Set<number>;
  lastSingleNote: string | null;
  rootLetter: NaturalNote;
  accidental: Accidental;
  rootOctaveOffset: 0 | 1;
  qualityId: ChordQualityId;
  playMode: PlayMode;
  transpose: number;
  voiceId: VoiceId;
  pressedId: string | null;
  onSelectRoot: (letter: NaturalNote, octaveOffset: 0 | 1) => void;
  onToggleAccidental: (target: -1 | 1) => void;
  onSelectQuality: (quality: ChordQualityId) => void;
  onChangePlayMode: (mode: PlayMode) => void;
  onShiftTranspose: (delta: -1 | 1) => void;
  onResetTranspose: () => void;
  onSelectVoice: (voiceId: VoiceId) => void;
  onReplay: () => void;
  onNoteDown: (midi: number, pointerId: number) => void;
  onNoteUp: (midi: number, pointerId: number) => void;
  onToggleOrientation: () => void;
  onOpenShortcuts: () => void;
}

export const LandscapeStudio: React.FC<LandscapeStudioProps> = ({
  chord,
  playTriggerId,
  soundingMidis,
  lastSingleNote,
  rootLetter,
  accidental,
  rootOctaveOffset,
  qualityId,
  playMode,
  transpose,
  voiceId,
  pressedId,
  onSelectRoot,
  onToggleAccidental,
  onSelectQuality,
  onChangePlayMode,
  onShiftTranspose,
  onResetTranspose,
  onSelectVoice,
  onReplay,
  onNoteDown,
  onNoteUp,
  onToggleOrientation,
  onOpenShortcuts,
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
        className="grid grid-cols-7 gap-1"
        role="group"
        aria-label={`근음 선택 (${octaveNum}옥타브)`}
      >
        {NATURAL_ROOTS.map((spec) => {
          const isSelected = rootLetter === spec.letter && rootOctaveOffset === offset;
          return (
            <button
              key={`ls-${spec.letter}-${offset}`}
              type="button"
              data-pressed={pressedId === `root-${spec.letter}-${offset}` ? 'true' : 'false'}
              onPointerDown={preventAndCall(() => onSelectRoot(spec.letter, offset))}
              aria-pressed={isSelected}
              aria-label={`${spec.letter}${octaveNum} 근음`}
              className={`pad-btn h-[clamp(30px,8.2dvh,46px)] lg:h-[48px] rounded-lg font-display flex items-baseline justify-center gap-[1px] border focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer ${
                isSelected
                  ? 'bg-[#e8a845] border-[#f5c270] text-[#17120a] shadow-[inset_0_-2px_0_rgba(120,76,12,0.35)]'
                  : isUpper
                    ? 'bg-[#23262e] border-[#313640] text-[#f2f0ec] hover:bg-[#2a2e38]'
                    : 'bg-[#1b1d23] border-[#292d36] text-[#dde0e6] hover:bg-[#232730]'
              }`}
            >
              <span className="text-[13px] sm:text-sm lg:text-base font-semibold leading-none self-center">
                {spec.letter}
              </span>
              <span
                className={`font-mono text-[8px] sm:text-[9px] font-medium leading-none self-center translate-y-[2px] tabular-nums ${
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
    <div className="mx-auto w-full max-w-7xl flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2">
      {/* Compact Horizontal Top Readout & Action Console */}
      <header className="flex items-center justify-between gap-2 sm:gap-3 rounded-xl bg-[#16181c] border border-[#252830] px-2.5 py-1.5 sm:px-3.5 sm:py-2 shrink-0">
        {/* Left: Wordmark + Tappable Chord Name */}
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 overflow-hidden">
          <span className="font-display text-sm font-semibold tracking-tight text-[#8f95a1] whitespace-nowrap shrink-0">
            Chordia
          </span>

          <button
            type="button"
            onPointerDown={preventAndCall(onReplay)}
            aria-label={`${chord.symbol} 코드 재생`}
            className="flex items-baseline gap-0.5 px-1.5 py-0.5 -my-0.5 rounded-lg hover:bg-[#20232a] focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer shrink-0"
          >
            <span
              key={playTriggerId}
              className={`font-display flex items-baseline leading-none text-[#f6f3ee] ${
                playTriggerId > 0 ? 'animate-readout' : ''
              }`}
            >
              <span className="text-2xl sm:text-3xl lg:text-4xl font-semibold">
                {chord.rootLetter}
              </span>
              {chord.accidental !== 0 && (
                <span className="text-base sm:text-xl lg:text-2xl font-medium text-[#e8a845] -translate-y-[0.16em]">
                  {chord.accidental === 1 ? '♯' : '♭'}
                </span>
              )}
              {chord.quality.symbolSuffix && (
                <span className="text-base sm:text-xl lg:text-2xl font-normal text-[#cfd3da] ml-0.5">
                  {chord.quality.symbolSuffix}
                </span>
              )}
            </span>
          </button>

          <div className="flex flex-col leading-tight min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#b8bec8] whitespace-nowrap">
              <span className="font-medium text-[#d8dce3]">{chord.quality.koreanName}</span>
              <span aria-hidden="true" className="text-[#4a505b]">·</span>
              <span className="font-mono tabular-nums text-[#9ca2ad]">
                {chord.rootName}
                {chord.rootOctave}
              </span>
              {chord.transpose !== 0 && (
                <>
                  <span aria-hidden="true" className="text-[#4a505b]">·</span>
                  <span className="font-mono tabular-nums text-[#5bc0ce]">
                    이조 {chord.transpose > 0 ? `+${chord.transpose}` : chord.transpose}
                  </span>
                </>
              )}
              {lastSingleNote && (
                <>
                  <span aria-hidden="true" className="text-[#4a505b]">·</span>
                  <span className="font-mono tabular-nums text-[#e8a845]">
                    {lastSingleNote}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] sm:text-xs leading-tight mt-0.5">
              <div className="flex items-center gap-1 whitespace-nowrap">
                {chord.notes.map((note, idx) => (
                  <React.Fragment key={`ls-n-${note.midi}-${idx}`}>
                    {idx > 0 && <span className="text-[#4a505b]">-</span>}
                    <span
                      className={
                        note.role === 'root'
                          ? soundingMidis.has(note.midi)
                            ? 'text-[#ffca70] font-semibold'
                            : 'text-[#e8a845] font-medium'
                          : soundingMidis.has(note.midi)
                            ? 'text-[#89e0ec] font-semibold'
                            : 'text-[#eceae5]'
                      }
                    >
                      {note.name}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <span aria-hidden="true" className="text-[#3e434d]">
                /
              </span>
              <div className="flex items-center gap-1 whitespace-nowrap">
                {chord.notes.map((note, idx) => (
                  <React.Fragment key={`ls-d-${note.midi}-${idx}`}>
                    {idx > 0 && <span className="text-[#4a505b]">-</span>}
                    <span
                      className={
                        note.role === 'root'
                          ? 'text-[#e8a845]'
                          : soundingMidis.has(note.midi)
                            ? 'text-[#89e0ec]'
                            : 'text-[#96aeb4]'
                      }
                    >
                      {note.degree}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Small Rotate + Shortcuts buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onPointerDown={preventAndCall(onToggleOrientation)}
            aria-label="세로 화면으로 전환"
            title="세로 화면으로 전환"
            className="pad-btn min-w-[34px] min-h-[34px] px-2 rounded-lg flex items-center justify-center gap-1 text-[11px] font-medium text-[#b5bac4] hover:text-[#f2f0ec] hover:bg-[#22252c] border border-[#2a2e37] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">세로</span>
          </button>

          <button
            type="button"
            onPointerDown={preventAndCall(onOpenShortcuts)}
            aria-label="PC 단축키 보기"
            title="단축키"
            className="pad-btn min-w-[34px] min-h-[34px] px-2 rounded-lg flex items-center justify-center gap-1 text-[11px] font-medium text-[#8f95a1] hover:text-[#f2f0ec] hover:bg-[#22252c] cursor-pointer whitespace-nowrap"
          >
            <Keyboard className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">단축키</span>
          </button>
        </div>
      </header>

      {/* Middle: Wide Full-Span 2-Octave Virtual Piano */}
      <div className="flex-1 min-h-[108px] sm:min-h-[132px]">
        <PianoKeyboard
          baseOctave={DEFAULT_OCTAVE}
          chord={chord}
          soundingMidis={soundingMidis}
          compact
          onNoteDown={onNoteDown}
          onNoteUp={onNoteUp}
        />
      </div>

      {/* Bottom: Side-by-side Root & Quality Decks */}
      <div className="grid grid-cols-12 gap-1.5 sm:gap-2 shrink-0">
        {/* Left: Dual-octave Root + Accidentals */}
        <div className="col-span-6 flex flex-col justify-between gap-1 rounded-xl bg-[#16181c] border border-[#252830] p-1.5 sm:p-2.5">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-medium text-[#b8bec8]">근음</span>
              <span className="text-[10px] font-mono text-[#6d737f] hidden sm:inline tabular-nums">
                C4–B4 · C3–B3
              </span>
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="임시표 선택">
              <button
                type="button"
                data-pressed={pressedId === 'acc-flat' ? 'true' : 'false'}
                onPointerDown={preventAndCall(() => onToggleAccidental(-1))}
                aria-pressed={accidental === -1}
                aria-label="플랫 (반음 내림)"
                className={`pad-btn min-w-[38px] min-h-[26px] sm:min-h-[30px] px-2 rounded-lg font-display text-sm font-medium flex items-center justify-center border cursor-pointer ${
                  accidental === -1
                    ? 'bg-[#e8a845] border-[#f4be66] text-[#17120a]'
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
                className={`pad-btn min-w-[38px] min-h-[26px] sm:min-h-[30px] px-2 rounded-lg font-display text-sm font-medium flex items-center justify-center border cursor-pointer ${
                  accidental === 1
                    ? 'bg-[#e8a845] border-[#f4be66] text-[#17120a]'
                    : 'bg-[#202329] border-[#2e323b] text-[#d6dae2] hover:bg-[#272b33]'
                }`}
              >
                ♯
              </button>
            </div>
          </div>

          {renderRootRow(1)}
          {renderRootRow(0)}
        </div>

        {/* Right: 4x3 Quality & Extension Grid */}
        <div className="col-span-6 flex flex-col justify-between gap-1 rounded-xl bg-[#16181c] border border-[#252830] p-1.5 sm:p-2.5">
          <div className="grid grid-cols-4 gap-1 h-full" role="group" aria-label="코드 퀄리티 선택">
            {CHORD_QUALITIES.map((q) => {
              const isSelected = qualityId === q.id;
              return (
                <button
                  key={`ls-${q.id}`}
                  type="button"
                  data-pressed={pressedId === `qual-${q.id}` ? 'true' : 'false'}
                  onPointerDown={preventAndCall(() => onSelectQuality(q.id))}
                  aria-pressed={isSelected}
                  aria-label={`${q.buttonLabel} (${q.koreanName})`}
                  className={`pad-btn relative min-h-[30px] h-full rounded-lg font-display text-[12px] sm:text-[13px] lg:text-sm font-medium flex items-center justify-center border focus-visible:outline-2 focus-visible:outline-[#45a9b8] cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#213a40] border-[#45a9b8] text-[#dff6fa]'
                      : 'bg-[#1f2228] border-[#2c3039] text-[#d9dce3] hover:bg-[#262a32]'
                  }`}
                >
                  <span>{q.buttonLabel}</span>
                  <span
                    className={`hidden lg:inline absolute top-0.5 right-1 font-mono text-[9px] leading-none ${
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
      </div>

      {/* Bottom Slim Integrated Transport & Voice Bar */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 rounded-xl bg-[#16181c] border border-[#252830] px-1.5 py-1 sm:px-2.5 sm:py-1.5 shrink-0">
        {/* Playback mode */}
        <div
          role="group"
          aria-label="연주 방식"
          className="flex items-center p-0.5 rounded-lg bg-[#0f1114] border border-[#23262e] shrink-0"
        >
          <button
            type="button"
            data-pressed={pressedId === 'mode-chord' ? 'true' : 'false'}
            onPointerDown={preventAndCall(() => onChangePlayMode('chord'))}
            aria-pressed={playMode === 'chord'}
            className={`pad-btn min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-md text-[10px] sm:text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              playMode === 'chord'
                ? 'bg-[#282c35] text-[#f4f1ec]'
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
            className={`pad-btn min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-md text-[10px] sm:text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              playMode === 'arp'
                ? 'bg-[#282c35] text-[#f4f1ec]'
                : 'text-[#878d99] hover:text-[#cbd0d9]'
            }`}
          >
            아르페지오
          </button>
        </div>

        {/* Embedded Voice Selector (5 voices) */}
        <VoiceSelector
          voiceId={voiceId}
          pressedId={pressedId}
          compact
          onSelectVoice={onSelectVoice}
        />

        {/* Transpose control */}
        <div
          role="group"
          aria-label="트랜스포즈 조절"
          className="flex items-center gap-0.5 rounded-lg bg-[#0f1114] border border-[#23262e] p-0.5 shrink-0"
        >
          <button
            type="button"
            disabled={!canTransposeDown}
            data-pressed={pressedId === 'trans-down' ? 'true' : 'false'}
            onPointerDown={preventAndCall(() => {
              if (canTransposeDown) onShiftTranspose(-1);
            })}
            aria-label="반음 내리기"
            className={`pad-btn min-w-[28px] min-h-[30px] sm:min-w-[32px] sm:min-h-[34px] rounded-md flex items-center justify-center ${
              canTransposeDown
                ? 'bg-[#1f2228] text-[#e6e8ec] hover:bg-[#2a2e37] cursor-pointer'
                : 'bg-transparent text-[#4b505a] cursor-not-allowed'
            }`}
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            data-pressed={pressedId === 'trans-reset' ? 'true' : 'false'}
            onPointerDown={preventAndCall(onResetTranspose)}
            aria-label={`트랜스포즈 ${transpose > 0 ? `+${transpose}` : transpose} 반음 (터치하여 0으로 초기화)`}
            className={`pad-btn min-w-[36px] sm:min-w-[44px] min-h-[30px] sm:min-h-[34px] px-1 rounded-md font-mono tabular-nums text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
              transpose !== 0
                ? 'bg-[#1b3035] text-[#7ed6e2]'
                : 'text-[#cfd3da] hover:bg-[#1a1d22]'
            }`}
          >
            {transpose > 0 ? `+${transpose}` : transpose === 0 ? '이조' : transpose}
          </button>
          <button
            type="button"
            disabled={!canTransposeUp}
            data-pressed={pressedId === 'trans-up' ? 'true' : 'false'}
            onPointerDown={preventAndCall(() => {
              if (canTransposeUp) onShiftTranspose(1);
            })}
            aria-label="반음 올리기"
            className={`pad-btn min-w-[28px] min-h-[30px] sm:min-w-[32px] sm:min-h-[34px] rounded-md flex items-center justify-center ${
              canTransposeUp
                ? 'bg-[#1f2228] text-[#e6e8ec] hover:bg-[#2a2e37] cursor-pointer'
                : 'bg-transparent text-[#4b505a] cursor-not-allowed'
            }`}
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {/* Replay CTA */}
        <button
          type="button"
          data-pressed={pressedId === 'replay' ? 'true' : 'false'}
          onPointerDown={preventAndCall(onReplay)}
          aria-label="현재 코드 재생"
          className="pad-btn min-w-[34px] min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg bg-[#e8a845] hover:bg-[#f0b455] text-[#17120a] flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Play className="w-3 h-3 fill-current" />
          <span className="hidden md:inline">재생</span>
        </button>
      </div>
    </div>
  );
};
