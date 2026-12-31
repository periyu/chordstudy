export type NaturalNote = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Accidental = -1 | 0 | 1; // -1: flat, 0: natural, 1: sharp
export type PlayMode = 'chord' | 'arp';

export type ChordQualityId =
  | 'maj'
  | 'm'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | '7'
  | 'maj7'
  | 'm7'
  | 'm7b5'
  | 'dim7'
  | 'add9';

export interface RootSpec {
  letter: NaturalNote;
  pc: number; // 0..11
}

export const NATURAL_ROOTS: RootSpec[] = [
  { letter: 'C', pc: 0 },
  { letter: 'D', pc: 2 },
  { letter: 'E', pc: 4 },
  { letter: 'F', pc: 5 },
  { letter: 'G', pc: 7 },
  { letter: 'A', pc: 9 },
  { letter: 'B', pc: 11 },
];

export const NATURAL_BY_LETTER: Record<NaturalNote, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] as const;

export type NoteRole = 'root' | 'guide' | 'tone';

export interface ChordQualityDef {
  id: ChordQualityId;
  buttonLabel: string;
  symbolSuffix: string;
  koreanName: string;
  intervals: number[]; // semitones from root
  degrees: string[];
  letterSteps: number[]; // diatonic letter offset from root letter (mod 7)
  roles: NoteRole[];
  shortcutKey: string;
}

export const CHORD_QUALITIES: ChordQualityDef[] = [
  {
    id: 'maj',
    buttonLabel: 'maj',
    symbolSuffix: '',
    koreanName: '장3화음',
    intervals: [0, 4, 7],
    degrees: ['1', '3', '5'],
    letterSteps: [0, 2, 4],
    roles: ['root', 'guide', 'tone'],
    shortcutKey: '1',
  },
  {
    id: 'm',
    buttonLabel: 'm',
    symbolSuffix: 'm',
    koreanName: '단3화음',
    intervals: [0, 3, 7],
    degrees: ['1', '♭3', '5'],
    letterSteps: [0, 2, 4],
    roles: ['root', 'guide', 'tone'],
    shortcutKey: '2',
  },
  {
    id: 'dim',
    buttonLabel: 'dim',
    symbolSuffix: 'dim',
    koreanName: '감3화음',
    intervals: [0, 3, 6],
    degrees: ['1', '♭3', '♭5'],
    letterSteps: [0, 2, 4],
    roles: ['root', 'guide', 'tone'],
    shortcutKey: '3',
  },
  {
    id: 'aug',
    buttonLabel: 'aug',
    symbolSuffix: 'aug',
    koreanName: '증3화음',
    intervals: [0, 4, 8],
    degrees: ['1', '3', '♯5'],
    letterSteps: [0, 2, 4],
    roles: ['root', 'guide', 'tone'],
    shortcutKey: '4',
  },
  {
    id: 'sus2',
    buttonLabel: 'sus2',
    symbolSuffix: 'sus2',
    koreanName: '서스펜디드 2',
    intervals: [0, 2, 7],
    degrees: ['1', '2', '5'],
    letterSteps: [0, 1, 4],
    roles: ['root', 'guide', 'tone'],
    shortcutKey: '5',
  },
  {
    id: 'sus4',
    buttonLabel: 'sus4',
    symbolSuffix: 'sus4',
    koreanName: '서스펜디드 4',
    intervals: [0, 5, 7],
    degrees: ['1', '4', '5'],
    letterSteps: [0, 3, 4],
    roles: ['root', 'guide', 'tone'],
    shortcutKey: '6',
  },
  {
    id: '7',
    buttonLabel: '7',
    symbolSuffix: '7',
    koreanName: '도미넌트 7',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', '♭7'],
    letterSteps: [0, 2, 4, 6],
    roles: ['root', 'guide', 'tone', 'guide'],
    shortcutKey: '7',
  },
  {
    id: 'maj7',
    buttonLabel: 'maj7',
    symbolSuffix: 'maj7',
    koreanName: '메이저 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    letterSteps: [0, 2, 4, 6],
    roles: ['root', 'guide', 'tone', 'guide'],
    shortcutKey: '8',
  },
  {
    id: 'm7',
    buttonLabel: 'm7',
    symbolSuffix: 'm7',
    koreanName: '마이너 7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', '♭3', '5', '♭7'],
    letterSteps: [0, 2, 4, 6],
    roles: ['root', 'guide', 'tone', 'guide'],
    shortcutKey: '9',
  },
  {
    id: 'm7b5',
    buttonLabel: 'm7b5',
    symbolSuffix: 'm7♭5',
    koreanName: '하프 디미니쉬드',
    intervals: [0, 3, 6, 10],
    degrees: ['1', '♭3', '♭5', '♭7'],
    letterSteps: [0, 2, 4, 6],
    roles: ['root', 'guide', 'tone', 'guide'],
    shortcutKey: '0',
  },
  {
    id: 'dim7',
    buttonLabel: 'dim7',
    symbolSuffix: 'dim7',
    koreanName: '디미니쉬드 7',
    intervals: [0, 3, 6, 9],
    degrees: ['1', '♭3', '♭5', '♭♭7'],
    letterSteps: [0, 2, 4, 6],
    roles: ['root', 'guide', 'tone', 'guide'],
    shortcutKey: '-',
  },
  {
    id: 'add9',
    buttonLabel: 'add9',
    symbolSuffix: 'add9',
    koreanName: '애드 나인',
    intervals: [0, 4, 7, 14],
    degrees: ['1', '3', '5', '9'],
    letterSteps: [0, 2, 4, 1],
    roles: ['root', 'guide', 'tone', 'guide'],
    shortcutKey: '=',
  },
];

export const QUALITY_BY_ID: Record<ChordQualityId, ChordQualityDef> = CHORD_QUALITIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ChordQualityId, ChordQualityDef>,
);

export const MIN_OCTAVE = 1;
export const MAX_OCTAVE = 5;
export const DEFAULT_OCTAVE = 3;

export const MIN_TRANSPOSE = -12;
export const MAX_TRANSPOSE = 12;

export function getRootPitchClass(letter: NaturalNote, accidental: Accidental): number {
  return (NATURAL_BY_LETTER[letter] + accidental + 12) % 12;
}

export function formatRootName(letter: NaturalNote, accidental: Accidental): string {
  if (accidental === 1) return `${letter}♯`;
  if (accidental === -1) return `${letter}♭`;
  return letter;
}

/**
 * Normalizes rare enharmonic spellings like E#, B#, Cb, Fb when toggling accidentals
 * so every button combination maps to an intuitive, unambiguous root key.
 */
export function resolveAccidentalToggle(
  currentLetter: NaturalNote,
  currentAccidental: Accidental,
  targetAccidental: -1 | 1,
): { letter: NaturalNote; accidental: Accidental } {
  if (currentAccidental === targetAccidental) {
    return { letter: currentLetter, accidental: 0 };
  }

  const targetPc = (NATURAL_BY_LETTER[currentLetter] + targetAccidental + 12) % 12;

  // Map pure white-key enharmonics cleanly (e.g., E# -> F, B# -> C, Fb -> E, Cb -> B)
  const naturalMatch = NATURAL_ROOTS.find((n) => n.pc === targetPc);
  if (naturalMatch) {
    return { letter: naturalMatch.letter, accidental: 0 };
  }

  return { letter: currentLetter, accidental: targetAccidental };
}

/**
 * Spells a note using the target diatonic letter when a single sharp/flat suffices,
 * otherwise falls back to a readable enharmonic spelling so users never see double sharps/flats.
 */
function spellChordTone(
  rootLetter: NaturalNote,
  rootAccidental: Accidental,
  pc: number,
  letterStep: number,
  preferFlats: boolean,
): string {
  const rootIdx = NATURAL_ROOTS.findIndex((n) => n.letter === rootLetter);
  const targetSpec = NATURAL_ROOTS[(rootIdx + letterStep) % 7];

  let diff = (pc - targetSpec.pc + 12) % 12;
  if (diff > 6) diff -= 12;

  if (diff === 0) return targetSpec.letter;
  if (diff === 1) return `${targetSpec.letter}♯`;
  if (diff === -1) return `${targetSpec.letter}♭`;

  // Avoid double flats/sharps for readability on dim7 / aug
  if (rootAccidental === -1 || preferFlats) {
    return FLAT_NAMES[pc];
  }
  return SHARP_NAMES[pc];
}

export interface ChordNoteInfo {
  midi: number;
  displayMidi: number;
  isWrapped: boolean;
  wrapDirection: -1 | 0 | 1;
  pc: number;
  name: string;
  degree: string;
  role: NoteRole;
  interval: number;
}

export interface ResolvedChord {
  rootLetter: NaturalNote;
  accidental: Accidental;
  rootName: string;
  rootPc: number;
  rootOctave: number;
  quality: ChordQualityDef;
  symbol: string;
  baseSymbol: string;
  transpose: number;
  notes: ChordNoteInfo[];
  noteNamesLabel: string;
  formulaLabel: string;
  rangeStartMidi: number;
  rangeEndMidi: number;
  rangeLabel: string;
}

const SHARP_ROOT_SPELLING: { letter: NaturalNote; accidental: Accidental }[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'C', accidental: 1 },
  { letter: 'D', accidental: 0 },
  { letter: 'D', accidental: 1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'F', accidental: 1 },
  { letter: 'G', accidental: 0 },
  { letter: 'G', accidental: 1 },
  { letter: 'A', accidental: 0 },
  { letter: 'A', accidental: 1 },
  { letter: 'B', accidental: 0 },
];

const FLAT_ROOT_SPELLING: { letter: NaturalNote; accidental: Accidental }[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'D', accidental: -1 },
  { letter: 'D', accidental: 0 },
  { letter: 'E', accidental: -1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'G', accidental: -1 },
  { letter: 'G', accidental: 0 },
  { letter: 'A', accidental: -1 },
  { letter: 'A', accidental: 0 },
  { letter: 'B', accidental: -1 },
  { letter: 'B', accidental: 0 },
];

export function resolveChord(
  inputRootLetter: NaturalNote,
  inputAccidental: Accidental,
  qualityId: ChordQualityId,
  baseOctave: number,
  transposeSemitones = 0,
  rootOctaveOffset: 0 | 1 = 0,
): ResolvedChord {
  const quality = QUALITY_BY_ID[qualityId];
  const inputRootPc = getRootPitchClass(inputRootLetter, inputAccidental);
  const inputRootName = formatRootName(inputRootLetter, inputAccidental);
  const baseSymbol = `${inputRootName}${quality.symbolSuffix}`;

  const rangeStartMidi = (baseOctave + 1) * 12; // C{baseOctave}
  const rangeEndMidi = rangeStartMidi + 23; // B{baseOctave + 1}
  const rootMidi = rangeStartMidi + rootOctaveOffset * 12 + inputRootPc + transposeSemitones;
  const effectiveRootPc = ((rootMidi % 12) + 12) % 12;
  const rootOctave = Math.floor(rootMidi / 12) - 1;

  let rootLetter = inputRootLetter;
  let accidental = inputAccidental;

  if (transposeSemitones !== 0) {
    // Use flat spellings when transposing down or starting from a flat root; sharp spellings otherwise
    const useFlatSpelling = transposeSemitones < 0 || inputAccidental === -1;
    const mapped = useFlatSpelling
      ? FLAT_ROOT_SPELLING[effectiveRootPc]
      : SHARP_ROOT_SPELLING[effectiveRootPc];
    rootLetter = mapped.letter;
    accidental = mapped.accidental;
  }

  const rootName = formatRootName(rootLetter, accidental);

  const preferFlats =
    accidental === -1 ||
    (accidental === 0 && (rootLetter === 'F' || qualityId === 'dim' || qualityId === 'dim7'));

  const notes: ChordNoteInfo[] = quality.intervals.map((interval, idx) => {
    const midi = rootMidi + interval;
    const pc = ((midi % 12) + 12) % 12;

    let displayMidi = midi;
    let wrapDirection: -1 | 0 | 1 = 0;

    while (displayMidi > rangeEndMidi) {
      displayMidi -= 12;
      wrapDirection = 1;
    }
    while (displayMidi < rangeStartMidi) {
      displayMidi += 12;
      wrapDirection = -1;
    }

    return {
      midi,
      displayMidi,
      isWrapped: wrapDirection !== 0,
      wrapDirection,
      pc,
      name: spellChordTone(rootLetter, accidental, pc, quality.letterSteps[idx], preferFlats),
      degree: quality.degrees[idx],
      role: quality.roles[idx],
      interval,
    };
  });

  return {
    rootLetter,
    accidental,
    rootName,
    rootPc: effectiveRootPc,
    rootOctave,
    quality,
    symbol: `${rootName}${quality.symbolSuffix}`,
    baseSymbol,
    transpose: transposeSemitones,
    notes,
    noteNamesLabel: notes.map((n) => n.name).join(' - '),
    formulaLabel: quality.degrees.join(' - '),
    rangeStartMidi,
    rangeEndMidi,
    rangeLabel: `C${baseOctave}–B${baseOctave + 1}`,
  };
}

export interface PianoKeyDef {
  midi: number;
  pc: number;
  octave: number;
  isBlack: boolean;
  label: string;
  whiteIndex: number; // 0..13 for white keys, or preceding white key index for black keys
}

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

export function buildTwoOctaveKeys(baseOctave: number): PianoKeyDef[] {
  const startMidi = (baseOctave + 1) * 12;
  const keys: PianoKeyDef[] = [];
  let whiteIdx = 0;

  for (let offset = 0; offset < 24; offset++) {
    const midi = startMidi + offset;
    const pc = midi % 12;
    const octave = Math.floor(midi / 12) - 1;
    const isBlack = BLACK_PCS.has(pc);

    if (isBlack) {
      keys.push({
        midi,
        pc,
        octave,
        isBlack: true,
        label: SHARP_NAMES[pc],
        whiteIndex: whiteIdx - 1,
      });
    } else {
      keys.push({
        midi,
        pc,
        octave,
        isBlack: false,
        label: `${SHARP_NAMES[pc]}${octave}`,
        whiteIndex: whiteIdx,
      });
      whiteIdx += 1;
    }
  }

  return keys;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToNoteName(midi: number, preferFlats = false): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${preferFlats ? FLAT_NAMES[pc] : SHARP_NAMES[pc]}${octave}`;
}
