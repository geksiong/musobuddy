# Development & Component Reference

This document provides developer guidelines for maintaining, extending, and building **MusoBuddy**.

---

## 1. Project Directory Structure

```
/
├── docs/                      # Documentation suite
│   ├── README.md              # Documentation entry point
│   ├── architecture.md        # State management, Web Audio, & persistence
│   ├── score-viewer.md        # Score renderers, ABC parser, ChordPro, & Annotations
│   ├── practice-tools.md      # Metronome, Tuner, Drone, Chords, Groove, & About Modal
│   └── development.md         # Developer guide (this file)
├── public/
│   ├── alphatab/              # AlphaTab engine & SoundFont soundbanks (`sonivox.sf2`)
│   └── pdfjs/                 # PDF.js CMaps & WASM decoders
├── src/
│   ├── components/            # UI Components grouped by domain
│   │   ├── AboutModal.tsx     # App description, feature list, & score formats modal
│   │   ├── Accompaniment/     # Backing tracks, Groove Engine, & chord progression explorer
│   │   │   ├── AccompanimentView.tsx
│   │   │   ├── ChordProgressionsModal.tsx
│   │   │   ├── GrooveEnginePanel.tsx
│   │   │   ├── SongLibraryPanel.tsx
│   │   │   ├── chordProgressionsData.ts
│   │   │   ├── grooveEngine.ts
│   │   │   ├── progressionPresets.ts
│   │   │   └── songLibrary.ts
│   │   ├── ChordExplorer/     # Fretboard & keyboard chord diagrams
│   │   │   └── ChordExplorer.tsx
│   │   ├── Drone/             # Reference tone generator view
│   │   │   └── DroneView.tsx
│   │   ├── Metronome/         # Precision metronome interface
│   │   │   └── MetronomeView.tsx
│   │   ├── Navigation/        # Quick practice tools side drawer
│   │   │   └── PracticeToolsPanel.tsx
│   │   ├── Score/             # Notation renderers, annotations, & audio player
│   │   │   ├── Abc2svgRenderer.tsx
│   │   │   ├── AbcRenderer.tsx
│   │   │   ├── AnnotationSidebar.tsx
│   │   │   ├── AnnotationToolbar.tsx
│   │   │   ├── ChordSheetRenderer.tsx
│   │   │   ├── GuitarProRenderer.tsx
│   │   │   ├── MusicXmlRenderer.tsx
│   │   │   ├── PdfAnnotationLayer.tsx
│   │   │   ├── PdfRenderer.tsx
│   │   │   ├── ScoreAudioPlayer.tsx
│   │   │   ├── ScoreErrorBoundary.tsx
│   │   │   ├── ScoreView.tsx
│   │   │   ├── annotationTypes.ts
│   │   │   └── usePdfAnnotations.ts
│   │   └── Tuner/             # Pitch detection view & needle gauge
│   │       └── TunerView.tsx
│   ├── contexts/              # React Context Providers
│   │   ├── AccompanimentContext.tsx
│   │   ├── AudioContext.tsx   # Master Web Audio API engine
│   │   ├── ScoreContext.tsx   # Score library state & local persistence
│   │   └── ThemeContext.tsx   # Light / Dark theme switcher
│   ├── hooks/                 # Reusable audio & tool hooks
│   │   ├── useDrone.ts
│   │   ├── useMetronome.ts
│   │   └── useTuner.ts
│   ├── lib/                   # Utility functions & parsers
│   │   ├── abcDetector.ts
│   │   ├── abcLanguage.ts
│   │   ├── abcTransposer.ts   # ABC pitch transposition logic
│   │   ├── chordSheetUtils.ts # ChordPro parsing & transposition
│   │   ├── chordSuggestions.ts# Harmonic suggestion engine
│   │   ├── mxlUtils.ts        # Compressed MusicXML reader
│   │   └── utils.ts           # Classnames utility (cn)
│   ├── App.tsx                # App root, header, footer bar, & view switcher
│   ├── constants.ts          # Default score samples & preset data
│   ├── index.css              # Global styles & Tailwind imports
│   ├── main.tsx               # App entry point
│   └── types.ts               # Shared TypeScript interfaces & enums
├── metadata.json              # Applet metadata configuration
├── package.json               # Dependencies & scripts
└── vite.config.ts             # Vite build configuration
```

Chord voicings for fretted instruments and keyboard come from the [musochords](https://github.com/geksiong/musochords) package.

---

## 2. Scripts & Build Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts Vite development server on port 3000 |
| `npm run build` | Builds production bundle into `dist/` |
| `npm run lint` | Runs TypeScript compiler check (`tsc --noEmit`) |
| `npm test` | Runs the tests in `test/`; they also run before each deployment |
| `npm run preview` | Previews the production build locally |

### Keeping the first load small

The main script only holds what the first page needs. The tabs, the score viewers and the libraries they use (abcjs, abc2svg, ChordSheetJS, CodeMirror, Tone.js, JSZip) load when they are first used, or in the background once the page has settled.

- `src/components/lazyParts.ts` lists these parts. Import them from there, not from their own files.
- A plain `import` of one of these libraries in a file that the main script uses puts it back into the first load. `test/firstLoad.test.ts` fails if that happens.
- `generateMidiForAbc` gives `null` until abcjs has loaded. Use `loadMidiForAbc` where you can wait.

### Updating musochords and musogrooves

Both are installed from version tags on GitHub, and musogrooves uses the musochords that is installed here. Remove both and install them again, with the versions you want:

```sh
npm uninstall musochords musogrooves
npm install github:geksiong/musochords#v0.3.2 github:geksiong/musogrooves#v0.1.4
```

Installing a new version of just one fails with `EALLOWGIT`: `.npmrc` has `allow-git=root`, and npm then refuses to replace a git package that another package depends on.

musogrooves `v0.1.4` takes any musochords `0.3.x`. Later ones need a new version of musogrooves.

### Keeping both lock files up to date

The deployment installs with npm (`package-lock.json`), and AI Studio uses Bun (`bun.lock`). After adding, removing or updating a package with npm, update Bun's file too, and commit both:

```sh
bun install --lockfile-only
```

Security fixes from `npm audit fix` only change npm's file. Run `bun audit fix` as well.

### Offline use

`npm run build` turns `src/serviceWorker.js` into `dist/sw.js`, with a list of the files that the app needs (`offlinePlugin` in `vite.config.ts`). The browser saves them, about 4 MB compressed, once the page has settled. The development server does not use it.

- A new deployment shows up on the next visit. A page that is still open shows the "Update Available" notice.
- If a new viewer needs a file from `public/`, add it to the list in `offlinePlugin`. Other files there are saved when they are first used.
- The app is in a folder of the site, `/musobuddy/`. Use `import.meta.env.BASE_URL` for addresses of files in `public/`, not a `/` at the start.

---

## 3. Web Audio Safety Best Practices

When modifying audio nodes in `AudioContext.tsx` or audio components:

1. **Exponential Ramps Must Be Greater Than Zero:**
   `gain.exponentialRampToValueAtTime(target, time)` throws an error if `target <= 0` or if the initial value is `0`. Always start ramps at `0.0001` or greater:
   ```typescript
   gain.gain.setValueAtTime(0.0001, now);
   gain.gain.linearRampToValueAtTime(0.2, now + 0.005);
   gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
   ```

2. **User Interaction for Audio Resume:**
   Browsers block Web Audio auto-play. Call `Tone.start()` or `audioContext.resume()` inside a user click/touch event handler.

3. **Cleanup Audio Resources:**
   Always disconnect custom nodes and stop scheduled oscillators in `useEffect` cleanup callbacks to prevent memory leaks and background noise.

---

## 4. UI & Styling Guidelines

- **Theme Consistency:** Use Tailwind's `dark:` modifier classes paired with `resolvedTheme === 'dark'` conditional checks.
- **Icon Set:** Always import icons from `lucide-react`.
- **Animations:** Use `framer-motion` (`AnimatePresence`, `motion.div`) for smooth view transitions, collapsible sidebars, modals, and active state indicators.

