import React, { createContext, useCallback, useContext, useState, useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import {
  GROOVE_PRESETS,
  GroovePlayer,
  addBeats,
  addPercussionLayer as withPercussionLayer,
  createProgression,
  deleteBeat as withoutBeat,
  insertBeat as withBeat,
  measureLength,
  removePercussionLayer as withoutPercussionLayer,
  semitonesBetweenKeys,
  setBeat,
  setDrumSet,
  setGrooveStep,
  setPercussionStep,
  toggleEnharmonicSpelling,
  togglePercussionSolo,
  toggleProgressionEnharmonics,
  updatePercussionLayer,
  type GroovePatternPreset,
  type GrooveSettings,
  type PercussionLayer,
  type PianoVoicing,
  type PianoVoicingStyle,
  type ProgressionChord,
  type TrackName
} from 'musogrooves';
import { InstrumentType } from '../types.ts';
import { transposeChords, transposeSong } from '../components/Accompaniment/transposeSong.ts';
import { useAudio } from './AudioContext.tsx';
import {
  getUserGroovePresets,
  saveUserGroovePreset,
  deleteUserGroovePreset
} from '../components/Accompaniment/userGrooves.ts';

interface EarlyPushNotification {
  sourceBeat: number;
  targetBeat: number;
  pushedChord: string;
}

export interface TrackVolumes {
  rhythm: number;
  bass: number;
  synth: number;
  percussion: number;
}

export interface TrackMutes {
  rhythm: boolean;
  bass: boolean;
  synth: boolean;
  percussion: boolean;
}

export interface TrackSolos {
  rhythm: boolean;
  bass: boolean;
  synth: boolean;
  percussion: boolean;
}

interface AccompanimentContextType {
  progression: ProgressionChord[];
  setProgression: React.Dispatch<React.SetStateAction<ProgressionChord[]>>;
  selectedBeatIndex: number | null;
  setSelectedBeatIndex: (index: number | null) => void;
  clearBeat: (index: number) => void;
  deleteBeat: (index: number) => void;
  insertBeat: (index: number, chordName?: string) => void;
  addBeat: (chordName?: string) => void;
  addMeasure: () => void;
  clearAll: () => void;
  arpeggioPreset: string;
  setArpeggioPreset: (preset: string) => void;
  arpeggioRate: string;
  setArpeggioRate: (rate: string) => void;

  // Selected Instruments per Track
  selectedRhythmInstrument: string;
  setSelectedRhythmInstrument: (inst: string) => void;
  selectedBassInstrument: string;
  setSelectedBassInstrument: (inst: string) => void;
  selectedSynthInstrument: string;
  setSelectedSynthInstrument: (inst: string) => void;
  selectedDrumSet: string;
  setSelectedDrumSet: (drumSetId: string) => void;

  // Track Mixer (Volumes, Mutes & Solos)
  trackVolumes: TrackVolumes;
  setTrackVolume: (track: keyof TrackVolumes, volume: number) => void;
  trackMutes: TrackMutes;
  setTrackMute: (track: keyof TrackMutes, muted: boolean) => void;
  trackSolos: TrackSolos;
  setTrackSolo: (track: keyof TrackSolos, soloed: boolean) => void;
  toggleTrackSolo: (track: keyof TrackSolos) => void;
  clearAllSolos: () => void;
  isAnyTrackSoloed: boolean;
  togglePercussionLayerSolo: (layerId: string) => void;

  // Legacy mappings
  selectedInstrument: InstrumentType;
  setSelectedInstrument: (inst: InstrumentType) => void;
  isBassEnabled: boolean;
  setIsBassEnabled: (enabled: boolean) => void;

  selectedLibraryRoot: string;
  setSelectedLibraryRoot: (root: string) => void;
  trackedChord: string | null;
  setTrackedChord: (chord: string | null) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  accompanimentVolume: number;
  setAccompanimentVolume: (volume: number) => void;
  isPendingStart: boolean;
  currentIndex: number;

  // 1-Bar Count-In
  isCountInEnabled: boolean;
  setIsCountInEnabled: (enabled: boolean) => void;
  isCountingIn: boolean;
  countInBeat: number;

  // Measure Tracking / Auto-Scroll
  isTrackMeasuresEnabled: boolean;
  setIsTrackMeasuresEnabled: (enabled: boolean) => void;

  // Keyboard Voicing & Voice Leading Engine
  voicingStyle: PianoVoicingStyle;
  setVoicingStyle: (style: PianoVoicingStyle) => void;
  progressionVoicings: readonly (PianoVoicing | null)[];
  currentVoicing: PianoVoicing | null;

  // Groove Engine
  isGrooveEngineEnabled: boolean;
  setIsGrooveEngineEnabled: (enabled: boolean) => void;
  activeGroovePattern: GroovePatternPreset;
  setActiveGroovePattern: React.Dispatch<React.SetStateAction<GroovePatternPreset>>;
  customGroovePresets: GroovePatternPreset[];
  saveCustomPreset: (preset: GroovePatternPreset) => void;
  deleteCustomPreset: (id: string) => void;
  updateActiveGroovePatternStep: (
    layerType: 'chord' | 'bass' | 'synth' | 'percussion',
    stepIndex: number,
    newValue: any,
    percussionLayerId?: string
  ) => void;
  updatePercussionLayerProps: (layerId: string, props: Partial<PercussionLayer>) => void;
  addPercussionLayer: (soundId?: string, name?: string) => void;
  removePercussionLayer: (layerId: string) => void;
  currentSubStepIndex: number;
  earlyPushEvent: EarlyPushNotification | null;

  // Measure / Section Labels
  measureLabels: Record<number, string>;
  setMeasureLabels: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  setMeasureLabel: (measureIndex: number, label: string) => void;
  deleteMeasureLabel: (measureIndex: number) => void;

  // Tools Drawer & Playback Navigation Integration
  isToolsDrawerOpen: boolean;
  setIsToolsDrawerOpen: (open: boolean) => void;
  activeToolsTab: 'library' | 'songs' | 'explorer';
  setActiveToolsTab: (tab: 'library' | 'songs' | 'explorer') => void;
  currentSongTitle: string;
  setCurrentSongTitle: (title: string) => void;
  currentKey: string;
  setCurrentKey: (key: string) => void;
  transposeShift: number;
  setTransposeShift: React.Dispatch<React.SetStateAction<number>>;
  handleTranspose: (semitones: number, toKey?: string) => void;
  /** Replaces the song with chords in the given key, moved by some semitones */
  loadChords: (title: string, chords: readonly string[], key: string, semitones: number) => void;
  handleToggleProgressionEnharmonics: () => void;
  handleSelectDirectKey: (newKeyRoot: string) => void;
  isGrooveEngineOpen: boolean;
  setIsGrooveEngineOpen: (open: boolean) => void;
  isVoicingInspectorOpen: boolean;
  setIsVoicingInspectorOpen: (open: boolean) => void;
}

const AccompanimentContext = createContext<AccompanimentContextType | null>(null);

const COUNT_IN_STORAGE_KEY = 'musobuddy_accompaniment_count_in_v1';
const TRACK_VOLUMES_STORAGE_KEY = 'musobuddy_track_volumes_v2';
const TRACK_MUTES_STORAGE_KEY = 'musobuddy_track_mutes_v2';
const TRACK_SOLOS_STORAGE_KEY = 'musobuddy_track_solos_v1';
const TRACK_MEASURES_STORAGE_KEY = 'musobuddy_track_measures_v1';

export const AccompanimentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progression, setProgression] = useState<ProgressionChord[]>([
    { id: '1a', name: 'C' },  { id: '1b', name: '' }, { id: '1c', name: '' }, { id: '1d', name: '' },
    { id: '2a', name: 'G' },  { id: '2b', name: '' }, { id: '2c', name: '' }, { id: '2d', name: '' },
    { id: '3a', name: 'Am' }, { id: '3b', name: '' }, { id: '3c', name: '' }, { id: '3d', name: '' },
    { id: '4a', name: 'F' },  { id: '4b', name: '' }, { id: '4c', name: '' }, { id: '4d', name: '' },
  ]);
  const [selectedBeatIndex, setSelectedBeatIndex] = useState<number | null>(0);
  const [arpeggioPreset, setArpeggioPreset] = useState('Block');
  const [arpeggioRate, setArpeggioRate] = useState('1x');

  // Multi-Track Instruments
  const [selectedRhythmInstrument, setSelectedRhythmInstrument] = useState<string>('rhythm_piano');
  const [selectedBassInstrument, setSelectedBassInstrument] = useState<string>('bass_upright');
  const [selectedSynthInstrument, setSelectedSynthInstrument] = useState<string>('synth_silk_pad');

  // Track Mixer (Volumes & Mutes)
  const [trackVolumes, setTrackVolumes] = useState<TrackVolumes>(() => {
    try {
      const saved = localStorage.getItem(TRACK_VOLUMES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { rhythm: 1.0, bass: 1.0, synth: 0.9, percussion: 1.0 };
  });

  const [trackMutes, setTrackMutes] = useState<TrackMutes>(() => {
    try {
      const saved = localStorage.getItem(TRACK_MUTES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { rhythm: false, bass: false, synth: false, percussion: false };
  });

  const [trackSolos, setTrackSolos] = useState<TrackSolos>(() => {
    try {
      const saved = localStorage.getItem(TRACK_SOLOS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { rhythm: false, bass: false, synth: false, percussion: false };
  });

  const setTrackVolume = (track: keyof TrackVolumes, vol: number) => {
    setTrackVolumes(prev => {
      const updated = { ...prev, [track]: Math.max(0, Math.min(1.5, vol)) };
      try { localStorage.setItem(TRACK_VOLUMES_STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const setTrackMute = (track: keyof TrackMutes, muted: boolean) => {
    setTrackMutes(prev => {
      const updated = { ...prev, [track]: muted };
      try { localStorage.setItem(TRACK_MUTES_STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const setTrackSolo = (track: keyof TrackSolos, soloed: boolean) => {
    setTrackSolos(prev => {
      const updated = { ...prev, [track]: soloed };
      try { localStorage.setItem(TRACK_SOLOS_STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const toggleTrackSolo = (track: keyof TrackSolos) => {
    setTrackSolos(prev => {
      const nextVal = !prev[track];
      const updated = { ...prev, [track]: nextVal };
      try { localStorage.setItem(TRACK_SOLOS_STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
    // When activating solo on a track that is currently muted, unmute it immediately
    if (!trackSolos[track] && trackMutes[track]) {
      setTrackMute(track, false);
    }
  };

  const isAnyTrackSoloed = useMemo(() => {
    return trackSolos.rhythm || trackSolos.bass || trackSolos.synth || trackSolos.percussion;
  }, [trackSolos]);

  const clearAllSolos = () => {
    const cleared: TrackSolos = { rhythm: false, bass: false, synth: false, percussion: false };
    setTrackSolos(cleared);
    try { localStorage.setItem(TRACK_SOLOS_STORAGE_KEY, JSON.stringify(cleared)); } catch {}
    setActiveGroovePattern(prev => {
      if (!prev || !prev.percussionLayers) return prev;
      if (!prev.percussionLayers.some(l => l.solo)) return prev;
      return {
        ...prev,
        percussionLayers: prev.percussionLayers.map(l => ({ ...l, solo: false }))
      };
    });
  };

  const togglePercussionLayerSolo = (layerId: string) => {
    setActiveGroovePattern(prev => togglePercussionSolo(prev, layerId));
  };

  // Backwards compatibility mappings
  const selectedInstrument = useMemo<InstrumentType>(() => {
    if (selectedRhythmInstrument.includes('rhodes') || selectedRhythmInstrument.includes('wurlitzer') || selectedRhythmInstrument.includes('dx7')) return InstrumentType.ElectricPiano;
    if (selectedRhythmInstrument.includes('guitar')) return InstrumentType.Guitar;
    if (selectedRhythmInstrument.includes('organ')) return InstrumentType.Organ;
    if (selectedRhythmInstrument.includes('strings')) return InstrumentType.Strings;
    if (selectedRhythmInstrument.includes('marimba')) return InstrumentType.Marimba;
    return InstrumentType.Piano;
  }, [selectedRhythmInstrument]);

  const setSelectedInstrument = (inst: InstrumentType) => {
    if (inst === InstrumentType.ElectricPiano) setSelectedRhythmInstrument('rhythm_rhodes');
    else if (inst === InstrumentType.Guitar) setSelectedRhythmInstrument('rhythm_guitar_acoustic');
    else if (inst === InstrumentType.Organ) setSelectedRhythmInstrument('rhythm_organ_b3');
    else if (inst === InstrumentType.Strings) setSelectedRhythmInstrument('rhythm_strings');
    else if (inst === InstrumentType.Marimba) setSelectedRhythmInstrument('rhythm_marimba');
    else setSelectedRhythmInstrument('rhythm_piano');
  };

  const isBassEnabled = !trackMutes.bass;
  const setIsBassEnabled = (enabled: boolean) => setTrackMute('bass', !enabled);

  const [selectedLibraryRoot, setSelectedLibraryRoot] = useState('C');
  const [trackedChord, setTrackedChord] = useState<string | null>(null);
  const [accompanimentVolume, setAccompanimentVolume] = useState(0.85);

  // 1-Bar Count-In State
  const [isCountInEnabled, setIsCountInEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(COUNT_IN_STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const setIsCountInEnabled = (enabled: boolean) => {
    setIsCountInEnabledState(enabled);
    try {
      localStorage.setItem(COUNT_IN_STORAGE_KEY, String(enabled));
    } catch {}
  };

  // Measure Tracking / Auto-scroll toggle
  const [isTrackMeasuresEnabled, setIsTrackMeasuresEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(TRACK_MEASURES_STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const setIsTrackMeasuresEnabled = (enabled: boolean) => {
    setIsTrackMeasuresEnabledState(enabled);
    try {
      localStorage.setItem(TRACK_MEASURES_STORAGE_KEY, String(enabled));
    } catch {}
  };

  // Keyboard Voicing & Voice Leading Engine State
  const [voicingStyle, setVoicingStyle] = useState<PianoVoicingStyle>('smooth_voice_leading');

  // Groove Engine State
  const [isGrooveEngineEnabled, setIsGrooveEngineEnabled] = useState(true);
  const [activeGroovePattern, setActiveGroovePattern] = useState<GroovePatternPreset>(GROOVE_PRESETS[0]);
  const [customGroovePresets, setCustomGroovePresets] = useState<GroovePatternPreset[]>(() => getUserGroovePresets());

  // Selected Drum Set State (Cohesive Drum Kit selector)
  const [selectedDrumSet, setSelectedDrumSetState] = useState<string>(() => {
    return activeGroovePattern.drumSetId || 'drumset_acoustic_studio';
  });

  const setSelectedDrumSet = (drumSetId: string) => {
    setSelectedDrumSetState(drumSetId);
    setActiveGroovePattern(prev => setDrumSet(prev, drumSetId));
  };

  // Sync instruments from active groove preset if specified
  useEffect(() => {
    if (activeGroovePattern) {
      if (activeGroovePattern.rhythmInstrument) setSelectedRhythmInstrument(activeGroovePattern.rhythmInstrument);
      if (activeGroovePattern.bassInstrument) setSelectedBassInstrument(activeGroovePattern.bassInstrument);
      if (activeGroovePattern.synthInstrument) setSelectedSynthInstrument(activeGroovePattern.synthInstrument);
      if (activeGroovePattern.drumSetId) setSelectedDrumSetState(activeGroovePattern.drumSetId);
    }
  }, [activeGroovePattern.id]);

  // The player does the timing and the voicings, and makes the sounds. It follows the settings above.
  const { metronome, metronomePattern } = useAudio();
  const [player] = useState(() => new GroovePlayer(metronome));
  const {
    isPlaying, isPendingStart, currentIndex, countInBeat, currentStep: currentSubStepIndex, push,
    voicings: progressionVoicings
  } = useSyncExternalStore(player.subscribe, player.getState);
  const isCountingIn = countInBeat > 0;
  const currentVoicing = progressionVoicings[currentIndex] ?? null;
  const earlyPushEvent = push && { sourceBeat: push.fromBeat + 1, targetBeat: push.toBeat + 1, pushedChord: push.chord };
  const masterLength = measureLength(metronomePattern);

  const settings = useMemo<GrooveSettings>(() => {
    const track = (name: TrackName) => ({ volume: trackVolumes[name] ?? 1, muted: !!trackMutes[name], solo: !!trackSolos[name] });
    return {
      progression,
      voicingStyle,
      groove: isGrooveEngineEnabled ? activeGroovePattern : null,
      arpeggio: { preset: arpeggioPreset, rate: arpeggioRate },
      instruments: { rhythm: selectedRhythmInstrument, bass: selectedBassInstrument, synth: selectedSynthInstrument },
      tracks: { rhythm: track('rhythm'), bass: track('bass'), synth: track('synth'), percussion: track('percussion') },
      volume: accompanimentVolume,
      countIn: isCountInEnabled
    };
  }, [
    progression, voicingStyle, isGrooveEngineEnabled, activeGroovePattern, arpeggioPreset, arpeggioRate,
    selectedRhythmInstrument, selectedBassInstrument, selectedSynthInstrument,
    trackVolumes, trackMutes, trackSolos, accompanimentVolume, isCountInEnabled
  ]);
  // Before painting, so that a new progression never shows with the voicings of the old one
  useLayoutEffect(() => player.update(settings), [player, settings]);
  useEffect(() => () => player.stop(), [player]);

  const setIsPlaying = useCallback((playing: boolean) => {
    if (playing) player.start();
    else player.stop();
  }, [player]);

  const saveCustomPreset = (preset: GroovePatternPreset) => {
    const updated = saveUserGroovePreset(preset);
    setCustomGroovePresets(updated);
    setActiveGroovePattern(preset);
  };

  const deleteCustomPreset = (id: string) => {
    const updated = deleteUserGroovePreset(id);
    setCustomGroovePresets(updated);
    if (activeGroovePattern.id === id) {
      setActiveGroovePattern(GROOVE_PRESETS[0]);
    }
  };

  const updateActiveGroovePatternStep = (
    layerType: 'chord' | 'bass' | 'synth' | 'percussion',
    stepIndex: number,
    newValue: any,
    percussionLayerId?: string
  ) => {
    setActiveGroovePattern(prev => {
      if (layerType !== 'percussion') return setGrooveStep(prev, layerType, stepIndex, newValue);
      return percussionLayerId ? setPercussionStep(prev, percussionLayerId, stepIndex, newValue) : prev;
    });
  };

  const updatePercussionLayerProps = (layerId: string, props: Partial<PercussionLayer>) => {
    setActiveGroovePattern(prev => updatePercussionLayer(prev, layerId, props));
  };

  const addPercussionLayer = (soundId?: string, name?: string) => {
    setActiveGroovePattern(prev => withPercussionLayer(prev, soundId, name));
  };

  const removePercussionLayer = (layerId: string) => {
    setActiveGroovePattern(prev => withoutPercussionLayer(prev, layerId));
  };

  const clearBeat = (index: number) => {
    setProgression(prev => setBeat(prev, index, ''));
  };

  const deleteBeat = (index: number) => {
    setProgression(prev => withoutBeat(prev, index));
    setSelectedBeatIndex(prev => {
      if (prev === null) return 0;
      if (prev >= index && prev > 0) return prev - 1;
      return prev;
    });
  };

  const insertBeat = (index: number, chordName: string = '') => {
    setProgression(prev => withBeat(prev, index, chordName));
    setSelectedBeatIndex(index);
  };

  const addBeat = (chordName: string = '') => {
    setProgression(prev => withBeat(prev, prev.length, chordName));
    setSelectedBeatIndex(progression.length);
  };

  const addMeasure = () => {
    setProgression(prev => addBeats(prev, masterLength));
  };

  const [measureLabels, setMeasureLabels] = useState<Record<number, string>>({});

  const setMeasureLabel = (measureIndex: number, label: string) => {
    setMeasureLabels(prev => {
      if (!label || label.trim() === '') {
        const next = { ...prev };
        delete next[measureIndex];
        return next;
      }
      return { ...prev, [measureIndex]: label.trim() };
    });
  };

  const deleteMeasureLabel = (measureIndex: number) => {
    setMeasureLabels(prev => {
      const next = { ...prev };
      delete next[measureIndex];
      return next;
    });
  };

  const clearAll = () => {
    setProgression(createProgression(Array(masterLength).fill('')));
    setMeasureLabels({});
    setSelectedBeatIndex(0);
    setIsPlaying(false);
  };

  // Tools Drawer & Navigation Integration State
  const [isToolsDrawerOpen, setIsToolsDrawerOpen] = useState(true);
  const [activeToolsTab, setActiveToolsTab] = useState<'library' | 'songs' | 'explorer'>('library');
  const [currentSongTitle, setCurrentSongTitle] = useState('Standard Progression');
  const [currentKey, setCurrentKey] = useState('C');
  const [transposeShift, setTransposeShift] = useState(0);
  const [isGrooveEngineOpen, setIsGrooveEngineOpen] = useState(false);
  const [isVoicingInspectorOpen, setIsVoicingInspectorOpen] = useState(false);

  const handleTranspose = (semitones: number, toKey?: string) => {
    const transposed = transposeSong(progression, currentKey, semitones, toKey);
    setProgression(transposed.progression);
    setCurrentKey(transposed.key);
    setTransposeShift(prev => prev + semitones);
    setTrackedChord(null); // the explorer goes back to the selected beat, with its new chord
  };

  const loadChords = (title: string, chords: readonly string[], key: string, semitones: number) => {
    const loaded = transposeChords(chords, key, semitones);
    setProgression(loaded.progression);
    setCurrentSongTitle(title);
    setCurrentKey(loaded.key);
    setTransposeShift(semitones);
    setMeasureLabels({});
  };

  const handleToggleProgressionEnharmonics = () => {
    setProgression(prev => toggleProgressionEnharmonics(prev));
    setCurrentKey(prev => toggleEnharmonicSpelling(prev));
  };

  const handleSelectDirectKey = (newKeyRoot: string) => {
    handleTranspose(semitonesBetweenKeys(currentKey, newKeyRoot), newKeyRoot);
  };

  const value = {
    progression, setProgression,
    selectedBeatIndex, setSelectedBeatIndex,
    clearBeat, deleteBeat, insertBeat, addBeat, addMeasure, clearAll,
    arpeggioPreset, setArpeggioPreset,
    arpeggioRate, setArpeggioRate,

    // Refreshed Instruments
    selectedRhythmInstrument, setSelectedRhythmInstrument,
    selectedBassInstrument, setSelectedBassInstrument,
    selectedSynthInstrument, setSelectedSynthInstrument,
    selectedDrumSet, setSelectedDrumSet,

    // Track Mixer
    trackVolumes, setTrackVolume,
    trackMutes, setTrackMute,
    trackSolos, setTrackSolo,
    toggleTrackSolo, clearAllSolos,
    isAnyTrackSoloed, togglePercussionLayerSolo,

    // Legacy
    selectedInstrument, setSelectedInstrument,
    isBassEnabled, setIsBassEnabled,

    selectedLibraryRoot, setSelectedLibraryRoot,
    trackedChord, setTrackedChord,
    isPlaying, setIsPlaying,
    accompanimentVolume, setAccompanimentVolume,
    isPendingStart,
    currentIndex,

    // 1-Bar Count-In
    isCountInEnabled, setIsCountInEnabled,
    isCountingIn,
    countInBeat,

    // Measure Tracking / Auto-Scroll
    isTrackMeasuresEnabled, setIsTrackMeasuresEnabled,

    // Keyboard Voicing & Voice Leading Engine
    voicingStyle, setVoicingStyle,
    progressionVoicings, currentVoicing,

    // Measure / Section Labels
    measureLabels, setMeasureLabels,
    setMeasureLabel, deleteMeasureLabel,

    // Groove Engine
    isGrooveEngineEnabled, setIsGrooveEngineEnabled,
    activeGroovePattern, setActiveGroovePattern,
    customGroovePresets, saveCustomPreset, deleteCustomPreset,
    updateActiveGroovePatternStep, updatePercussionLayerProps,
    addPercussionLayer, removePercussionLayer,
    currentSubStepIndex,
    earlyPushEvent,

    // Tools Drawer & Navigation Integration
    isToolsDrawerOpen, setIsToolsDrawerOpen,
    activeToolsTab, setActiveToolsTab,
    currentSongTitle, setCurrentSongTitle,
    currentKey, setCurrentKey,
    transposeShift, setTransposeShift,
    handleTranspose, loadChords, handleToggleProgressionEnharmonics, handleSelectDirectKey,
    isGrooveEngineOpen, setIsGrooveEngineOpen,
    isVoicingInspectorOpen, setIsVoicingInspectorOpen,
  };

  return (
    <AccompanimentContext.Provider value={value}>
      {children}
    </AccompanimentContext.Provider>
  );
};

export const useAccompaniment = () => {
  const context = useContext(AccompanimentContext);
  if (!context) throw new Error('useAccompaniment must be used within an AccompanimentProvider');
  return context;
};
