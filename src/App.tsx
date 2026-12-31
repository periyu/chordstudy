import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, RotateCw } from 'lucide-react';
import { ChordDisplay } from './components/ChordDisplay';
import { ControlDeck } from './components/ControlDeck';
import { LandscapeStudio } from './components/LandscapeStudio';
import { PianoKeyboard } from './components/PianoKeyboard';
import { ShortcutSheet } from './components/ShortcutSheet';
import { VoiceSelector } from './components/VoiceSelector';
import { audioEngine, type VoiceId } from './lib/audioEngine';
import {
  CHORD_QUALITIES,
  DEFAULT_OCTAVE,
  MAX_TRANSPOSE,
  MIN_TRANSPOSE,
  NATURAL_ROOTS,
  midiToNoteName,
  resolveAccidentalToggle,
  resolveChord,
  type Accidental,
  type ChordQualityId,
  type NaturalNote,
  type PlayMode,
} from './lib/musicTheory';

export default function App() {
  const [rootLetter, setRootLetter] = useState<NaturalNote>('C');
  const [accidental, setAccidental] = useState<Accidental>(0);
  const [rootOctaveOffset, setRootOctaveOffset] = useState<0 | 1>(0);
  const [qualityId, setQualityId] = useState<ChordQualityId>('maj7');
  const [playMode, setPlayMode] = useState<PlayMode>('chord');
  const [transpose, setTranspose] = useState<number>(0);
  const [voiceId, setVoiceId] = useState<VoiceId>('piano');

  const [playTriggerId, setPlayTriggerId] = useState<number>(0);
  const [soundingMidis, setSoundingMidis] = useState<Set<number>>(() => new Set());
  const [lastSingleNote, setLastSingleNote] = useState<string | null>(null);
  const [pressedId, setPressedId] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);

  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));
  const [orientationOverride, setOrientationOverride] = useState<
    'auto' | 'portrait' | 'landscape'
  >('auto');

  const pressTimerRef = useRef<number | null>(null);
  const singleNoteTimerRef = useRef<number | null>(null);

  const chord = useMemo(
    () =>
      resolveChord(rootLetter, accidental, qualityId, DEFAULT_OCTAVE, transpose, rootOctaveOffset),
    [rootLetter, accidental, qualityId, transpose, rootOctaveOffset],
  );

  // Unlock Web Audio API on the very first user gesture anywhere in the app
  useEffect(() => {
    const unlockAudio = () => {
      audioEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
    window.addEventListener('keydown', unlockAudio, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      audioEngine.cancelArpeggio();
      audioEngine.stopAllManual();
    };
  }, []);

  // Track viewport dimensions & real orientation changes
  useEffect(() => {
    const updateSize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    const handleOrientationChange = () => {
      // Reset manual override when the device physically rotates
      setOrientationOverride('auto');
      updateSize();
    };

    window.addEventListener('resize', updateSize, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  const viewportIsPortrait = viewport.height >= viewport.width;
  const isCompactLandscapeDevice = !viewportIsPortrait && viewport.width < 1024;
  const isLandscapeLayout =
    orientationOverride === 'landscape' ||
    (orientationOverride === 'auto' && isCompactLandscapeDevice);
  const useCssRotate90 = orientationOverride === 'landscape' && viewportIsPortrait;

  const handleToggleOrientation = useCallback(() => {
    const nextMode: 'portrait' | 'landscape' = isLandscapeLayout ? 'portrait' : 'landscape';
    setOrientationOverride(nextMode);

    // Attempt native orientation lock when supported (e.g., Android Capacitor WebView / fullscreen)
    const orientationApi = screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    if (orientationApi && typeof orientationApi.lock === 'function') {
      void orientationApi.lock(nextMode).catch(() => {
        // Fallback CSS layout / 90-degree rotation handles environments where lock is disallowed
      });
    }
  }, [isLandscapeLayout]);

  const flashControl = useCallback((id: string) => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
    }
    setPressedId(id);
    pressTimerRef.current = window.setTimeout(() => {
      setPressedId((prev) => (prev === id ? null : prev));
    }, 150);
  }, []);

  const playChordNotes = useCallback(
    (midiNotes: number[], mode: PlayMode) => {
      setPlayTriggerId((n) => n + 1);
      setSoundingMidis(new Set());

      audioEngine.playChord(midiNotes, mode, (midi, _idx, isDone) => {
        if (isDone) {
          setSoundingMidis(new Set());
          return;
        }
        if (mode === 'chord') {
          setSoundingMidis(new Set(midiNotes));
        } else {
          setSoundingMidis((prev) => {
            const next = new Set(prev);
            next.add(midi);
            return next;
          });
        }
      });
    },
    [],
  );

  const handleSelectRoot = useCallback(
    (letter: NaturalNote, octaveOffset: 0 | 1) => {
      flashControl(`root-${letter}-${octaveOffset}`);
      setRootLetter(letter);
      setRootOctaveOffset(octaveOffset);
      // Normalize enharmonics cleanly (E#/B#/Cb/Fb -> natural)
      if (
        (letter === 'E' && accidental === 1) ||
        (letter === 'B' && accidental === 1) ||
        (letter === 'C' && accidental === -1) ||
        (letter === 'F' && accidental === -1)
      ) {
        setAccidental(0);
      }
      audioEngine.cancelArpeggio();
      setSoundingMidis(new Set());
    },
    [accidental, flashControl],
  );

  const handleToggleAccidental = useCallback(
    (target: -1 | 1) => {
      flashControl(target === -1 ? 'acc-flat' : 'acc-sharp');
      const resolved = resolveAccidentalToggle(rootLetter, accidental, target);
      setRootLetter(resolved.letter);
      setAccidental(resolved.accidental);
      audioEngine.cancelArpeggio();
      setSoundingMidis(new Set());
    },
    [accidental, flashControl, rootLetter],
  );

  const handleSelectQuality = useCallback(
    (nextQuality: ChordQualityId) => {
      flashControl(`qual-${nextQuality}`);
      setQualityId(nextQuality);
      const nextChord = resolveChord(
        rootLetter,
        accidental,
        nextQuality,
        DEFAULT_OCTAVE,
        transpose,
        rootOctaveOffset,
      );
      playChordNotes(
        nextChord.notes.map((n) => n.midi),
        playMode,
      );
    },
    [accidental, flashControl, playChordNotes, playMode, rootLetter, rootOctaveOffset, transpose],
  );

  const handleChangePlayMode = useCallback(
    (mode: PlayMode) => {
      flashControl(mode === 'chord' ? 'mode-chord' : 'mode-arp');
      setPlayMode(mode);
      playChordNotes(
        chord.notes.map((n) => n.midi),
        mode,
      );
    },
    [chord, flashControl, playChordNotes],
  );

  const handleSetRootOctave = useCallback(
    (octaveOffset: 0 | 1) => {
      if (rootOctaveOffset === octaveOffset) return;
      flashControl(`root-${rootLetter}-${octaveOffset}`);
      setRootOctaveOffset(octaveOffset);
      audioEngine.cancelArpeggio();
      setSoundingMidis(new Set());
    },
    [flashControl, rootLetter, rootOctaveOffset],
  );

  const handleShiftTranspose = useCallback(
    (delta: -1 | 1) => {
      const nextTranspose = Math.min(MAX_TRANSPOSE, Math.max(MIN_TRANSPOSE, transpose + delta));
      if (nextTranspose === transpose) return;
      flashControl(delta < 0 ? 'trans-down' : 'trans-up');
      setTranspose(nextTranspose);
      audioEngine.cancelArpeggio();
      setSoundingMidis(new Set());
    },
    [flashControl, transpose],
  );

  const handleResetTranspose = useCallback(() => {
    flashControl('trans-reset');
    if (transpose === 0) return;
    setTranspose(0);
    audioEngine.cancelArpeggio();
    setSoundingMidis(new Set());
  }, [flashControl, transpose]);

  const handleSelectVoice = useCallback(
    (nextVoice: VoiceId) => {
      flashControl(`voice-${nextVoice}`);
      setVoiceId(nextVoice);
      audioEngine.setVoice(nextVoice);
    },
    [flashControl],
  );

  const handleReplay = useCallback(() => {
    flashControl('replay');
    playChordNotes(
      chord.notes.map((n) => n.midi),
      playMode,
    );
  }, [chord, flashControl, playChordNotes, playMode]);

  const handleNoteDown = useCallback(
    (midi: number, pointerId: number) => {
      audioEngine.noteOn(midi, pointerId);
      const preferFlats = accidental === -1;
      setLastSingleNote(midiToNoteName(midi, preferFlats));
      if (singleNoteTimerRef.current !== null) {
        window.clearTimeout(singleNoteTimerRef.current);
      }
      singleNoteTimerRef.current = window.setTimeout(() => {
        setLastSingleNote(null);
      }, 1800);
    },
    [accidental],
  );

  const handleNoteUp = useCallback((midi: number, pointerId: number) => {
    audioEngine.noteOff(midi, pointerId);
  }, []);

  // PC keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();

      if (e.key === 'Escape' && shortcutsOpen) {
        setShortcutsOpen(false);
        return;
      }

      // Natural roots C..B (keeps active octave row)
      const upper = key.toUpperCase();
      if (NATURAL_ROOTS.some((r) => r.letter === upper)) {
        e.preventDefault();
        handleSelectRoot(upper as NaturalNote, rootOctaveOffset);
        return;
      }

      // Accidentals: [ (flat) / ] (sharp)
      if (e.key === '[') {
        e.preventDefault();
        handleToggleAccidental(-1);
        return;
      }
      if (e.key === ']') {
        e.preventDefault();
        handleToggleAccidental(1);
        return;
      }

      // Qualities: 1..9, 0, -, =
      const qualityMatch = CHORD_QUALITIES.find((q) => q.shortcutKey === e.key);
      if (qualityMatch) {
        e.preventDefault();
        handleSelectQuality(qualityMatch.id);
        return;
      }

      // Root octave row switch (lower C3-B3 / upper C4-B4)
      if (e.key === 'ArrowLeft' || e.key === ',') {
        e.preventDefault();
        handleSetRootOctave(0);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === '.') {
        e.preventDefault();
        handleSetRootOctave(1);
        return;
      }

      // Transpose shift & reset
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleShiftTranspose(-1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleShiftTranspose(1);
        return;
      }
      if (key === 'r') {
        e.preventDefault();
        handleResetTranspose();
        return;
      }

      // Playback mode toggle
      if (key === 'p') {
        e.preventDefault();
        handleChangePlayMode(playMode === 'chord' ? 'arp' : 'chord');
        return;
      }

      // Replay chord
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleReplay();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleChangePlayMode,
    handleReplay,
    handleResetTranspose,
    handleSelectQuality,
    handleSelectRoot,
    handleSetRootOctave,
    handleShiftTranspose,
    handleToggleAccidental,
    playMode,
    rootOctaveOffset,
    shortcutsOpen,
  ]);

  if (isLandscapeLayout) {
    return (
      <div
        className={`bg-[#0e0f11] flex flex-col overflow-hidden ${
          useCssRotate90 ? 'rotated-landscape' : 'landscape-safe-shell w-full h-dvh'
        }`}
      >
        <LandscapeStudio
          chord={chord}
          playTriggerId={playTriggerId}
          soundingMidis={soundingMidis}
          lastSingleNote={lastSingleNote}
          rootLetter={rootLetter}
          accidental={accidental}
          rootOctaveOffset={rootOctaveOffset}
          qualityId={qualityId}
          playMode={playMode}
          transpose={transpose}
          voiceId={voiceId}
          pressedId={pressedId}
          onSelectRoot={handleSelectRoot}
          onToggleAccidental={handleToggleAccidental}
          onSelectQuality={handleSelectQuality}
          onChangePlayMode={handleChangePlayMode}
          onShiftTranspose={handleShiftTranspose}
          onResetTranspose={handleResetTranspose}
          onSelectVoice={handleSelectVoice}
          onReplay={handleReplay}
          onNoteDown={handleNoteDown}
          onNoteUp={handleNoteUp}
          onToggleOrientation={handleToggleOrientation}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
        <ShortcutSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    );
  }

  return (
    <div className="safe-area-shell w-full h-dvh bg-[#0e0f11] flex flex-col overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl flex-1 min-h-0 flex flex-col justify-between gap-2 sm:gap-3 lg:gap-4 lg:justify-center">
        {/* Compact single-row header */}
        <header className="flex items-center justify-between px-1 shrink-0 min-h-[34px]">
          <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#f2f0ec] whitespace-nowrap shrink-0">
            Chordia
          </span>

          <div className="flex items-center gap-1 -mr-1">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleToggleOrientation();
              }}
              aria-label="가로 화면으로 전환"
              title="가로 화면으로 전환"
              className="pad-btn inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] px-2 rounded-lg text-xs font-medium text-[#b5bac4] hover:text-[#f2f0ec] hover:bg-[#1a1c21] border border-[#252830] cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">가로</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setShortcutsOpen(true);
              }}
              aria-label="PC 단축키 보기"
              className="pad-btn inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#8f95a1] hover:text-[#f2f0ec] hover:bg-[#1a1c21] cursor-pointer whitespace-nowrap"
            >
              <Keyboard className="w-3.5 h-3.5 shrink-0" />
              <span>단축키</span>
            </button>
          </div>
        </header>

        {/* Top: Chord Information Display */}
        <div className="shrink-0">
          <ChordDisplay
            chord={chord}
            playTriggerId={playTriggerId}
            soundingMidis={soundingMidis}
            lastSingleNote={lastSingleNote}
            onReplay={handleReplay}
          />
        </div>

        {/* Middle: 2-Octave Virtual Piano Keyboard */}
        <div className="shrink-0">
          <PianoKeyboard
            baseOctave={DEFAULT_OCTAVE}
            chord={chord}
            soundingMidis={soundingMidis}
            onNoteDown={handleNoteDown}
            onNoteUp={handleNoteUp}
          />
        </div>

        {/* Voice / Timbre Selector */}
        <div className="shrink-0">
          <VoiceSelector
            voiceId={voiceId}
            pressedId={pressedId}
            onSelectVoice={handleSelectVoice}
          />
        </div>

        {/* Bottom: Root (2 Octave Rows), Quality, Playback Mode, Transpose Controls */}
        <div className="mt-auto lg:mt-0 shrink-0">
          <ControlDeck
            rootLetter={rootLetter}
            accidental={accidental}
            rootOctaveOffset={rootOctaveOffset}
            qualityId={qualityId}
            playMode={playMode}
            transpose={transpose}
            pressedId={pressedId}
            onSelectRoot={handleSelectRoot}
            onToggleAccidental={handleToggleAccidental}
            onSelectQuality={handleSelectQuality}
            onChangePlayMode={handleChangePlayMode}
            onShiftTranspose={handleShiftTranspose}
            onResetTranspose={handleResetTranspose}
            onReplay={handleReplay}
          />
        </div>
      </div>

      <ShortcutSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
