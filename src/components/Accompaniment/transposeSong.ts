import { createProgression, parseNote, type ProgressionChord } from 'musogrooves';

/** A beat that remembers the chord name it was given, so that transposing back brings it back. */
interface TransposedBeat extends ProgressionChord {
  written?: {
    name: string;
    key: string;
    semitones: number; // moved since then
    shown: string; // the name after moving; if the beat has another, it was edited since
  };
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const PITCHES = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const NOTE = '[A-G](?:##|bb|#|b|♯|♭)?';

const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** Spells a note by its place in the key: the flat third of C, Eb, becomes F in D and Gb in Eb. */
function moveNote(note: string, fromKey: string, toKey: string, semitones: number): string {
  const from = parseNote(note);
  const oldKey = parseNote(fromKey);
  const newKey = parseNote(toKey);
  if (!from || !oldKey || !newKey) return note;

  const pitch = mod12(from.pitchClass + semitones);
  const letter = (from.letter - oldKey.letter + newKey.letter + 7) % 7;
  const accidental = mod12(pitch - PITCHES[letter] + 6) - 6;
  const name = LETTERS[letter] + (accidental === 1 ? '#' : accidental === -1 ? 'b' : '');
  const isPlain = Math.abs(accidental) <= 1 && !['Cb', 'Fb', 'E#', 'B#'].includes(name);
  return isPlain ? name : MAJOR_KEYS[pitch];
}

const moveChord = (chord: string, fromKey: string, toKey: string, semitones: number): string =>
  chord
    .replace(new RegExp(`^${NOTE}`, 'i'), note => moveNote(note, fromKey, toKey, semitones))
    .replace(new RegExp(`/(${NOTE})$`, 'i'), (_, note) => `/${moveNote(note, fromKey, toKey, semitones)}`);

function isMinorKey(progression: ProgressionChord[], key: string): boolean {
  const tonic = parseNote(key)?.pitchClass;
  const chord = progression.find(beat => parseNote(beat.name)?.pitchClass === tonic);
  return !!chord && /^[A-G](?:#|b|♯|♭)?(?:m(?!aj)|-)/.test(chord.name);
}

/** Moves a song from its key. Without a `toKey`, the usual name of the new key is used. */
export function transposeSong(
  progression: ProgressionChord[], key: string, semitones: number, toKey?: string
): { progression: ProgressionChord[]; key: string } {
  const beats = progression.map((beat: TransposedBeat) => {
    const written = beat.written?.shown === beat.name
      ? beat.written
      : { name: beat.name, key, semitones: 0 };
    return { beat, written: { ...written, semitones: written.semitones + semitones } };
  });

  // Back where a chord was written, the key gets the name it had there
  const home = beats.find(({ beat, written }) => beat.name && mod12(written.semitones) === 0)?.written.key;
  const usualKeys = isMinorKey(progression, key) ? MINOR_KEYS : MAJOR_KEYS;
  const newKey = toKey ?? home ?? usualKeys[mod12((parseNote(key)?.pitchClass ?? 0) + semitones)];

  return {
    key: newKey,
    progression: beats.map(({ beat, written }): TransposedBeat => {
      const isHome = mod12(written.semitones) === 0 && written.key === newKey;
      const name = isHome ? written.name : moveChord(written.name, written.key, newKey, written.semitones);
      return { ...beat, name, written: { ...written, shown: name } };
    }),
  };
}

/** The chords of a song, moved from its key as given in the library or a score: "Eb Minor", "F#m", "Ador". */
export function transposeChords(chords: readonly string[], key: string, semitones: number) {
  const root = key.replace('♯', '#').replace('♭', 'b').match(/^\s*([A-G][#b]?)/)?.[1] ?? 'C';
  return transposeSong(createProgression(chords), root, semitones);
}
