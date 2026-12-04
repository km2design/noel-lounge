(() => {
  'use strict';

  /* =========================================================================
     0. PERSISTENT USER PREFERENCES (localStorage)
     ========================================================================= */
  const STORAGE_KEY = 'noel-lounge-prefs-v1';

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function savePrefs(partial) {
    try {
      const cur = loadPrefs();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cur, ...partial }));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }

  const prefs = loadPrefs();

  /* =========================================================================
     1. MUSICAL THEORY & 10 CLASSIC CHRISTMAS SONG ARRANGEMENTS
     ========================================================================= */
  const NOTE_MAP = {};
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT_ALIAS = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
  for (let oct = 1; oct <= 7; oct++) {
    NOTE_NAMES.forEach((name, idx) => {
      NOTE_MAP[name + oct] = (oct + 1) * 12 + idx;
    });
    Object.entries(FLAT_ALIAS).forEach(([flat, sharp]) => {
      NOTE_MAP[flat + oct] = NOTE_MAP[sharp + oct];
    });
  }

  function n(name) {
    return NOTE_MAP[name] ?? 60;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  const CHORD_DEFS = {
    C:     { root: 'C3', notes: ['C4', 'E4', 'G4'] },
    Cmaj7: { root: 'C3', notes: ['C4', 'E4', 'G4', 'B4'] },
    Cm:    { root: 'C3', notes: ['C4', 'Eb4', 'G4'] },
    D:     { root: 'D3', notes: ['D4', 'F#4', 'A4'] },
    D7:    { root: 'D3', notes: ['C4', 'D4', 'F#4', 'A4'] },
    Dm:    { root: 'D3', notes: ['D4', 'F4', 'A4'] },
    Dm7:   { root: 'D3', notes: ['C4', 'D4', 'F4', 'A4'] },
    E:     { root: 'E3', notes: ['E4', 'G#4', 'B4'] },
    E7:    { root: 'E3', notes: ['D4', 'E4', 'G#4', 'B4'] },
    Em:    { root: 'E3', notes: ['E4', 'G4', 'B4'] },
    Em7:   { root: 'E3', notes: ['D4', 'E4', 'G4', 'B4'] },
    F:     { root: 'F2', notes: ['C4', 'F4', 'A4'] },
    Fmaj7: { root: 'F2', notes: ['C4', 'E4', 'F4', 'A4'] },
    G:     { root: 'G2', notes: ['B3', 'D4', 'G4'] },
    G7:    { root: 'G2', notes: ['B3', 'D4', 'F4', 'G4'] },
    Gm:    { root: 'G2', notes: ['Bb3', 'D4', 'G4'] },
    Gm7:   { root: 'G2', notes: ['Bb3', 'D4', 'F4', 'G4'] },
    A:     { root: 'A2', notes: ['C#4', 'E4', 'A4'] },
    A7:    { root: 'A2', notes: ['C#4', 'E4', 'G4', 'A4'] },
    Am:    { root: 'A2', notes: ['C4', 'E4', 'A4'] },
    Am7:   { root: 'A2', notes: ['C4', 'E4', 'G4', 'A4'] },
    Bb:    { root: 'Bb2', notes: ['Bb3', 'D4', 'F4'] },
    B7:    { root: 'B2', notes: ['B3', 'D#4', 'F#4', 'A4'] },
    Bm:    { root: 'B2', notes: ['B3', 'D4', 'F#4'] }
  };

  function seqMelody(items, startBeat = 0) {
    const out = [];
    let t = startBeat;
    for (const [noteName, dur, vel = 0.85] of items) {
      if (noteName) {
        out.push({ time: t, dur, midi: n(noteName), vel });
      }
      t += dur;
    }
    return { events: out, endBeat: t };
  }

  function seqChords(items, startBeat = 0) {
    const out = [];
    let t = startBeat;
    for (const [chordName, dur] of items) {
      if (chordName && CHORD_DEFS[chordName]) {
        out.push({
          time: t,
          dur,
          name: chordName,
          root: n(CHORD_DEFS[chordName].root),
          notes: CHORD_DEFS[chordName].notes.map(n)
        });
      }
      t += dur;
    }
    return out;
  }

  function makeSong({ id, titleZh, titleEn, keyDesc, bpm, beatsPerBar, melodySeq, chordSeq, pickupBeats = 0, passes = 2 }) {
    const mel1 = seqMelody(melodySeq, 0);
    const totalLoopBeats = Math.ceil(mel1.endBeat / beatsPerBar) * beatsPerBar;
    const chords1 = seqChords(chordSeq, pickupBeats);

    const melody = [];
    const chords = [];
    for (let p = 0; p < passes; p++) {
      const offset = p * totalLoopBeats;
      for (const ev of mel1.events) {
        melody.push({
          time: ev.time + offset,
          dur: ev.dur,
          midi: ev.midi,
          vel: p === 1 ? Math.min(1, ev.vel * 1.06) : ev.vel,
          pass: p
        });
      }
      for (const ch of chords1) {
        chords.push({
          time: ch.time + offset,
          dur: ch.dur,
          name: ch.name,
          root: ch.root,
          notes: ch.notes,
          pass: p
        });
      }
    }
    return {
      id,
      type: 'synth',
      titleZh,
      titleEn,
      keyDesc,
      bpm,
      beatsPerBar,
      totalBeats: totalLoopBeats * passes,
      melody,
      chords
    };
  }

  const BUILTIN_SONGS = [
    makeSong({
      id: 'jingle-bells',
      titleZh: '聖誕鈴聲',
      titleEn: 'Jingle Bells',
      keyDesc: 'G 大調 · 經典歡樂派對開場',
      bpm: 122,
      beatsPerBar: 4,
      melodySeq: [
        ['B4',1],['B4',1],['B4',2],
        ['B4',1],['B4',1],['B4',2],
        ['B4',1],['D5',1],['G4',1.5],['A4',0.5],
        ['B4',3.5],[null,0.5],
        ['C5',1],['C5',1],['C5',1.5],['C5',0.5],
        ['C5',1],['B4',1],['B4',1],['B4',0.5],['B4',0.5],
        ['B4',1],['A4',1],['A4',1],['B4',1],
        ['A4',2],['D5',2],
        ['B4',1],['B4',1],['B4',2],
        ['B4',1],['B4',1],['B4',2],
        ['B4',1],['D5',1],['G4',1.5],['A4',0.5],
        ['B4',3.5],[null,0.5],
        ['C5',1],['C5',1],['C5',1.5],['C5',0.5],
        ['C5',1],['B4',1],['B4',1],['B4',0.5],['B4',0.5],
        ['D5',1],['D5',1],['C5',1],['A4',1],
        ['G4',3.5],[null,0.5],
        ['D4',1],['B4',1],['A4',1],['G4',1],
        ['D4',3],['D4',0.5],['D4',0.5],
        ['D4',1],['B4',1],['A4',1],['G4',1],
        ['E4',3.5],[null,0.5],
        ['E4',1],['C5',1],['B4',1],['A4',1],
        ['F#4',3.5],[null,0.5],
        ['D5',1],['D5',1],['C5',1],['A4',1],
        ['B4',3.5],[null,0.5],
        ['D4',1],['B4',1],['A4',1],['G4',1],
        ['D4',3.5],[null,0.5],
        ['D4',1],['B4',1],['A4',1],['G4',1],
        ['E4',3],['E4',1],
        ['E4',1],['C5',1],['B4',1],['A4',1],
        ['D5',1],['D5',1],['D5',1],['D5',1],
        ['E5',1],['D5',1],['C5',1],['A4',1],
        ['G4',3.5],[null,0.5]
      ],
      chordSeq: [
        ['G',4],['G',4],['G',4],['G',4],
        ['C',4],['G',4],['A7',4],['D7',4],
        ['G',4],['G',4],['G',4],['G',4],
        ['C',4],['G',4],['D7',4],['G',4],
        ['G',4],['G',4],['G',4],['C',4],
        ['C',4],['D7',4],['D7',4],['G',4],
        ['G',4],['G',4],['G',4],['C',4],
        ['C',4],['D7',4],['D7',4],['G',4]
      ]
    }),
    makeSong({
      id: 'we-wish-you',
      titleZh: '祝你聖誕快樂',
      titleEn: 'We Wish You a Merry Christmas',
      keyDesc: 'G 大調 · 溫馨 3/4 圓舞曲',
      bpm: 134,
      beatsPerBar: 3,
      pickupBeats: 1,
      melodySeq: [
        ['D4',1],
        ['G4',1],['G4',0.5],['A4',0.5],['G4',0.5],['F#4',0.5],
        ['E4',1],['E4',1],['E4',1],
        ['A4',1],['A4',0.5],['B4',0.5],['A4',0.5],['G4',0.5],
        ['F#4',1],['D4',1],['D4',1],
        ['B4',1],['B4',0.5],['C5',0.5],['B4',0.5],['A4',0.5],
        ['G4',1],['E4',1],['D4',0.5],['D4',0.5],
        ['E4',1],['A4',1],['F#4',1],
        ['G4',2],['D4',1],
        ['G4',1],['G4',1],['G4',1],
        ['F#4',2],['F#4',1],
        ['G4',1],['F#4',1],['E4',1],
        ['D4',2],['A4',1],
        ['B4',1],['A4',1],['G4',1],
        ['D5',1],['D4',1],['D4',0.5],['D4',0.5],
        ['E4',1],['A4',1],['F#4',1],
        ['G4',2]
      ],
      chordSeq: [
        ['G',3],['C',3],['A7',3],['D7',3],
        ['B7',3],['Em',3],['C',1.5],['D7',1.5],['G',3],
        ['G',3],['D',3],['Em',3],['D7',3],
        ['G',3],['D',3],['C',1.5],['D7',1.5],['G',2]
      ]
    }),
    makeSong({
      id: 'silent-night',
      titleZh: '平安夜',
      titleEn: 'Silent Night',
      keyDesc: 'C 大調 · 柔和燭光抒情曲',
      bpm: 92,
      beatsPerBar: 3,
      melodySeq: [
        ['G4',1.5],['A4',0.5],['G4',1],
        ['E4',3],
        ['G4',1.5],['A4',0.5],['G4',1],
        ['E4',3],
        ['D5',2],['D5',1],
        ['B4',3],
        ['C5',2],['C5',1],
        ['G4',3],
        ['A4',2],['A4',1],
        ['C5',1.5],['B4',0.5],['A4',1],
        ['G4',1.5],['A4',0.5],['G4',1],
        ['E4',3],
        ['A4',2],['A4',1],
        ['C5',1.5],['B4',0.5],['A4',1],
        ['G4',1.5],['A4',0.5],['G4',1],
        ['E4',3],
        ['D5',2],['D5',1],
        ['F5',1.5],['D5',0.5],['B4',1],
        ['C5',3],
        ['E5',3],
        ['C5',1],['G4',1],['E4',1],
        ['G4',1.5],['F4',0.5],['D4',1],
        ['C4',3],
        ['C4',2.5],[null,0.5]
      ],
      chordSeq: [
        ['C',3],['C',3],['C',3],['C',3],
        ['G7',3],['G7',3],['C',3],['C',3],
        ['F',3],['F',3],['C',3],['C',3],
        ['F',3],['F',3],['C',3],['C',3],
        ['G7',3],['G7',3],['C',3],['Am7',3],
        ['C',3],['G7',3],['C',3],['C',3]
      ]
    }),
    makeSong({
      id: 'deck-the-halls',
      titleZh: '裝點大廳',
      titleEn: 'Deck the Halls',
      keyDesc: 'F 大調 · 熱鬧輕快聚會氣氛',
      bpm: 124,
      beatsPerBar: 4,
      melodySeq: [
        ['C5',1.5],['Bb4',0.5],['A4',1],['G4',1],
        ['F4',1],['G4',1],['A4',1],['F4',1],
        ['G4',0.5],['A4',0.5],['Bb4',0.5],['G4',0.5],['A4',1.5],['G4',0.5],
        ['F4',1],['E4',1],['F4',2],
        ['C5',1.5],['Bb4',0.5],['A4',1],['G4',1],
        ['F4',1],['G4',1],['A4',1],['F4',1],
        ['G4',0.5],['A4',0.5],['Bb4',0.5],['G4',0.5],['A4',1.5],['G4',0.5],
        ['F4',1],['E4',1],['F4',2],
        ['G4',1.5],['A4',0.5],['Bb4',1],['G4',1],
        ['A4',1.5],['Bb4',0.5],['C5',1],['G4',1],
        ['A4',0.5],['B4',0.5],['C5',1],['D5',0.5],['E5',0.5],['F5',1],
        ['E5',1],['D5',1],['C5',2],
        ['C5',1.5],['Bb4',0.5],['A4',1],['G4',1],
        ['F4',1],['G4',1],['A4',1],['F4',1],
        ['D5',0.5],['D5',0.5],['D5',0.5],['D5',0.5],['C5',1.5],['Bb4',0.5],
        ['A4',1],['G4',1],['F4',2]
      ],
      chordSeq: [
        ['F',4],['F',2],['Dm',2],['Bb',2],['C7',2],['F',4],
        ['F',4],['F',2],['Dm',2],['Bb',2],['C7',2],['F',4],
        ['C7',4],['F',2],['C',2],['Am',2],['G7',2],['C',4],
        ['F',4],['F',2],['Dm',2],['Bb',2],['C7',2],['F',4]
      ]
    }),
    makeSong({
      id: 'o-christmas-tree',
      titleZh: '聖誕樹',
      titleEn: 'O Christmas Tree (O Tannenbaum)',
      keyDesc: 'F 大調 · 優雅爵士 3/4 拍',
      bpm: 108,
      beatsPerBar: 3,
      pickupBeats: 1,
      melodySeq: [
        ['C4',1],
        ['F4',0.75],['F4',0.25],['F4',1],['G4',1],
        ['A4',0.75],['A4',0.25],['A4',1.5],['A4',0.5],
        ['G4',0.5],['A4',0.5],['Bb4',1],['E4',1],
        ['G4',1],['F4',1],['C4',1],
        ['F4',0.75],['F4',0.25],['F4',1],['G4',1],
        ['A4',0.75],['A4',0.25],['A4',1.5],['A4',0.5],
        ['G4',0.5],['A4',0.5],['Bb4',1],['E4',1],
        ['G4',1],['F4',1],['C5',1],
        ['C5',0.5],['A4',0.5],['D5',1.5],['C5',0.5],
        ['C5',0.5],['Bb4',0.5],['Bb4',1.5],['Bb4',0.5],
        ['Bb4',0.5],['G4',0.5],['C5',1.5],['Bb4',0.5],
        ['Bb4',0.5],['A4',0.5],['A4',1],['C4',1],
        ['F4',0.75],['F4',0.25],['F4',1],['G4',1],
        ['A4',0.75],['A4',0.25],['A4',1.5],['A4',0.5],
        ['G4',0.5],['A4',0.5],['Bb4',1],['E4',1],
        ['G4',1],['F4',1]
      ],
      chordSeq: [
        ['F',3],['Fmaj7',3],['Gm7',1.5],['C7',1.5],['F',3],
        ['F',3],['Fmaj7',3],['Gm7',1.5],['C7',1.5],['F',3],
        ['F',1.5],['Dm7',1.5],['Gm7',3],['C7',3],['F',3],
        ['F',3],['Fmaj7',3],['Gm7',1.5],['C7',1.5],['F',2]
      ]
    }),
    makeSong({
      id: 'joy-to-the-world',
      titleZh: '普世歡騰',
      titleEn: 'Joy to the World',
      keyDesc: 'D 大調 · 明亮喜慶頌歌',
      bpm: 112,
      beatsPerBar: 4,
      melodySeq: [
        ['D5',1],['C#5',0.75],['B4',0.25],['A4',1.5],['G4',0.5],
        ['F#4',1],['E4',1],['D4',1.5],['A4',0.5],
        ['B4',1.5],['B4',0.5],['C#5',1.5],['C#5',0.5],
        ['D5',1.5],['D5',0.5],['D5',0.5],['C#5',0.5],['B4',0.5],['A4',0.5],
        ['A4',0.75],['G4',0.25],['F#4',0.5],['D5',0.5],['D5',0.5],['C#5',0.5],['B4',0.5],['A4',0.5],
        ['A4',0.75],['G4',0.25],['F#4',0.5],['F#4',0.5],['F#4',0.5],['F#4',0.5],['F#4',0.5],['F#4',0.25],['G4',0.25],
        ['A4',1.5],['G4',0.25],['F#4',0.25],['E4',0.5],['E4',0.5],['E4',0.5],['E4',0.25],['F#4',0.25],
        ['G4',1.5],['F#4',0.25],['E4',0.25],['D4',0.5],['D5',1],['B4',0.5],
        ['A4',0.75],['G4',0.25],['F#4',0.5],['G4',0.5],['F#4',1],['E4',1],
        ['D4',3.5],[null,0.5]
      ],
      chordSeq: [
        ['D',4],['G',1],['A7',1],['D',2],
        ['G',2],['A7',2],['D',4],
        ['D',4],['D',4],['D',2],['A7',2],
        ['A7',2],['D',2],['D',2],['A7',2],
        ['D',4]
      ]
    }),
    makeSong({
      id: 'jolly-old-st-nick',
      titleZh: '快樂的聖誕老人',
      titleEn: 'Jolly Old Saint Nicholas',
      keyDesc: 'G 大調 · 輕快俏皮派對小調',
      bpm: 118,
      beatsPerBar: 4,
      melodySeq: [
        ['B4',1],['B4',1],['B4',1],['B4',1],
        ['A4',1],['A4',1],['A4',2],
        ['G4',1],['G4',1],['G4',1],['G4',1],
        ['B4',3.5],[null,0.5],
        ['C5',1],['C5',1],['C5',1],['C5',1],
        ['B4',1],['B4',1],['B4',2],
        ['A4',1],['B4',1],['A4',1],['G4',1],
        ['A4',3.5],[null,0.5],
        ['B4',1],['B4',1],['B4',1],['B4',1],
        ['A4',1],['A4',1],['A4',2],
        ['G4',1],['G4',1],['G4',1],['G4',1],
        ['B4',3.5],[null,0.5],
        ['C5',1],['C5',1],['C5',1],['C5',1],
        ['B4',1],['B4',1],['B4',2],
        ['A4',1],['B4',1],['C5',1],['A4',1],
        ['G4',3.5],[null,0.5]
      ],
      chordSeq: [
        ['G',4],['D7',4],['Em',4],['Bm',4],
        ['C',4],['G',4],['A7',4],['D7',4],
        ['G',4],['D7',4],['Em',4],['Bm',4],
        ['C',4],['G',4],['D7',4],['G',4]
      ]
    }),
    makeSong({
      id: 'up-on-the-housetop',
      titleZh: '屋頂上的聖誕老人',
      titleEn: 'Up on the Housetop',
      keyDesc: 'C 大調 · 歡樂交換禮物必備',
      bpm: 126,
      beatsPerBar: 4,
      melodySeq: [
        ['G4',1],['G4',0.5],['A4',0.5],['G4',1],['E4',1],
        ['C4',1],['E4',1],['G4',2],
        ['A4',1],['A4',1],['G4',1],['E4',1],
        ['D4',1],['G4',1],['G4',2],
        ['G4',1],['G4',0.5],['A4',0.5],['G4',1],['E4',1],
        ['C4',1],['E4',1],['G4',2],
        ['A4',1],['A4',0.5],['A4',0.5],['G4',1],['E4',1],
        ['D4',1],['B3',1],['C4',2],
        ['F4',1],['F4',1],['A4',2],
        ['G4',1],['G4',1],['E4',2],
        ['D4',1],['D4',1],['G4',2],
        ['G4',1],['G4',1],['E4',2],
        ['G4',1],['G4',0.5],['A4',0.5],['G4',1],['E4',1],
        ['A4',1],['A4',1],['A4',2],
        ['G4',1],['G4',0.5],['A4',0.5],['G4',1],['E4',1],
        ['D4',1],['B3',1],['C4',2]
      ],
      chordSeq: [
        ['C',4],['C',4],['F',2],['C',2],['G7',4],
        ['C',4],['C',4],['F',2],['C',2],['G7',2],['C',2],
        ['F',4],['C',4],['G7',4],['C',4],
        ['C',4],['F',4],['C',4],['G7',2],['C',2]
      ]
    }),
    makeSong({
      id: 'we-three-kings',
      titleZh: '東方三博士',
      titleEn: 'We Three Kings',
      keyDesc: 'E 小調轉 G 大調 · 迷人復古爵士感',
      bpm: 118,
      beatsPerBar: 3,
      melodySeq: [
        ['B4',2],['A4',1],
        ['G4',2],['E4',1],
        ['F#4',1],['G4',1],['F#4',1],
        ['E4',3],
        ['B4',2],['A4',1],
        ['G4',2],['E4',1],
        ['F#4',1],['G4',1],['F#4',1],
        ['E4',3],
        ['G4',2],['G4',1],
        ['A4',2],['A4',1],
        ['B4',2],['B4',1],
        ['D5',1],['C5',1],['B4',1],
        ['A4',1],['B4',1],['A4',1],
        ['G4',2],['F#4',1],
        ['E4',3],
        ['A4',3],
        ['G4',2],['G4',1],
        ['G4',2],['D4',1],
        ['G4',2],['E4',1],
        ['G4',3],
        ['G4',2],['G4',1],
        ['G4',2],['D4',1],
        ['G4',2],['E4',1],
        ['G4',3],
        ['G4',2],['A4',1],
        ['B4',2],['C5',1],
        ['B4',2],['A4',1],
        ['B4',2],['A4',1],
        ['G4',2],['G4',1],
        ['G4',2],['D4',1],
        ['G4',2],['E4',1],
        ['G4',3]
      ],
      chordSeq: [
        ['Em',3],['Em',3],['B7',3],['Em',3],
        ['Em',3],['Em',3],['B7',3],['Em',3],
        ['G',3],['D',3],['G',3],['G',3],
        ['Am7',3],['Em',3],['B7',3],['D7',3],
        ['G',3],['G',3],['C',3],['G',3],
        ['G',3],['G',3],['C',3],['G',3],
        ['Em7',3],['D',3],['G',3],['D7',3],
        ['G',3],['D7',3],['C',3],['G',3]
      ]
    }),
    makeSong({
      id: 'auld-lang-syne',
      titleZh: '友誼萬歲',
      titleEn: 'Auld Lang Syne',
      keyDesc: 'F 大調 · 溫馨舉杯壓軸金曲',
      bpm: 96,
      beatsPerBar: 4,
      pickupBeats: 1,
      melodySeq: [
        ['C4',1],
        ['F4',1.5],['F4',0.5],['F4',1],['A4',1],
        ['G4',1.5],['F4',0.5],['G4',1],['A4',1],
        ['F4',1.5],['F4',0.5],['A4',1],['C5',1],
        ['D5',3],['D5',1],
        ['C5',1.5],['A4',0.5],['A4',1],['F4',1],
        ['G4',1.5],['F4',0.5],['G4',1],['A4',1],
        ['F4',1.5],['D4',0.5],['D4',1],['C4',1],
        ['F4',3],['D5',1],
        ['C5',1.5],['A4',0.5],['A4',1],['F4',1],
        ['G4',1.5],['F4',0.5],['G4',1],['D5',1],
        ['C5',1.5],['A4',0.5],['A4',1],['C5',1],
        ['D5',3],['F5',1],
        ['C5',1.5],['A4',0.5],['A4',1],['F4',1],
        ['G4',1.5],['F4',0.5],['G4',1],['A4',0.5],['G4',0.5],
        ['F4',1.5],['D4',0.5],['D4',1],['C4',1],
        ['F4',3]
      ],
      chordSeq: [
        ['F',4],['C7',4],['F',2],['Dm7',2],['Bb',4],
        ['F',4],['C7',4],['Dm7',2],['Bb',2],['F',4],
        ['F',4],['C7',4],['F',2],['Dm7',2],['Bb',4],
        ['F',4],['C7',4],['Dm7',2],['Bb',2],['F',3]
      ]
    })
  ];

  /* =========================================================================
     2. PARTY STYLE CONFIGURATIONS
     ========================================================================= */
  const STYLES = {
    jazz: {
      nameZh: '爐邊爵士',
      badge: '爐邊爵士 Cozy Jazz',
      tempoMult: 0.90,
      reverbWet: 0.30,
      masterCutoff: 5800,
      swing: 0.08
    },
    party: {
      nameZh: '歡樂派對',
      badge: '歡樂派對 Festive Party',
      tempoMult: 1.06,
      reverbWet: 0.24,
      masterCutoff: 9500,
      swing: 0.0
    },
    musicbox: {
      nameZh: '溫馨音樂盒',
      badge: '溫馨音樂盒 Music Box',
      tempoMult: 0.88,
      reverbWet: 0.44,
      masterCutoff: 11000,
      swing: 0.0
    },
    lofi: {
      nameZh: '冬夜 Lo-Fi',
      badge: '冬夜 Lo-Fi Winter Chill',
      tempoMult: 0.82,
      reverbWet: 0.34,
      masterCutoff: 2400,
      swing: 0.06
    }
  };

  /* =========================================================================
     3. POLYPHONIC WEB AUDIO ENGINE + AMBIENT SOUNDSCAPE (CLEAN & LEAK-FREE)
     ========================================================================= */
  class ChristmasAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.masterFilter = null;
      this.compressor = null;
      this.limiter = null;
      this.analyser = null;
      this.convolver = null;
      this.reverbWet = null;
      this.noiseBuffer = null;
      this.mediaSource = null;

      this.ambGains = { fire: null, wind: null, vinyl: null, bell: null };
      // Default all ambience to 0% so initial music playback is 100% pure & crystal clear
      this.ambLevels = {
        fire: (prefs.ambFire ?? 0) / 100,
        wind: (prefs.ambWind ?? 0) / 100,
        vinyl: (prefs.ambVinyl ?? 0) / 100,
        bell: (prefs.ambBell ?? 0) / 100
      };
      this.ambTimers = [];

      this.masterVolume = (prefs.volume ?? 78) / 100;
      this.muted = false;
      this.currentStyle = STYLES[prefs.style] ? prefs.style : 'jazz';
    }

    init(audioEl) {
      // iOS 17+ Safari: allow Web Audio playback even when hardware Silent switch is ON
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch {
        // Ignore on browsers without audioSession API
      }

      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();

      // Synchronous 1-sample silent buffer unlock for older iOS Safari versions
      try {
        const unlockBuf = this.ctx.createBuffer(1, 1, 22050);
        const unlockSrc = this.ctx.createBufferSource();
        unlockSrc.buffer = unlockBuf;
        unlockSrc.connect(this.ctx.destination);
        unlockSrc.start(0);
        unlockSrc.onended = () => this._safeDisconnect([unlockSrc]);
      } catch {
        // Ignore unlock errors
      }

      // Gentle bus glue compressor
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3;
      this.compressor.attack.value = 0.012;
      this.compressor.release.value = 0.18;

      // Brickwall safety limiter to completely prevent digital clipping / distortion
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -3;
      this.limiter.knee.value = 4;
      this.limiter.ratio.value = 18;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.08;

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = STYLES[this.currentStyle].masterCutoff;
      this.masterFilter.Q.value = 0.5;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;

      // Generous headroom on music bus to keep chords silky & distortion-free
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.66;

      // Lightweight warm room reverb (1.35s stereo)
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this._createReverbIR(1.35, 2.6);
      this.reverbWet = this.ctx.createGain();
      this.reverbWet.gain.value = STYLES[this.currentStyle].reverbWet * 0.72;

      this.musicGain.connect(this.masterFilter);
      this.musicGain.connect(this.convolver);
      this.convolver.connect(this.reverbWet);
      this.reverbWet.connect(this.masterFilter);

      this.masterFilter.connect(this.compressor);
      this.compressor.connect(this.limiter);
      this.limiter.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      if (audioEl) {
        this.mediaSource = this.ctx.createMediaElementSource(audioEl);
        this.mediaSource.connect(this.limiter);
      }

      this.noiseBuffer = this._createNoiseBuffer(3);
      this._initAmbience();
    }

    _safeDisconnect(nodes) {
      for (const node of nodes) {
        try {
          if (node) node.disconnect();
        } catch {
          // Ignore already disconnected nodes
        }
      }
    }

    _createReverbIR(duration, decay) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * duration);
      const buf = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.72 + white * 0.28;
          data[i] = lp * env * 0.32;
        }
      }
      return buf;
    }

    _createNoiseBuffer(seconds) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(1, len, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _initAmbience() {
      const ctx = this.ctx;

      // 1. Fireplace (routed through limiter + shared persistent filter for zero node leaks)
      const fireGain = ctx.createGain();
      fireGain.gain.value = this.ambLevels.fire * 0.32;
      fireGain.connect(this.limiter);
      this.ambGains.fire = fireGain;

      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = this.noiseBuffer;
      rumbleSrc.loop = true;
      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.value = 150;
      const rumbleLevel = ctx.createGain();
      rumbleLevel.gain.value = 0.35;
      rumbleSrc.connect(rumbleFilter).connect(rumbleLevel).connect(fireGain);
      rumbleSrc.start();

      const crackleBus = ctx.createBiquadFilter();
      crackleBus.type = 'bandpass';
      crackleBus.frequency.value = 2100;
      crackleBus.Q.value = 2.6;
      crackleBus.connect(fireGain);

      this.ambTimers.push(setInterval(() => {
        if (document.hidden || !this.ctx || this.ctx.state !== 'running' || this.ambLevels.fire <= 0.01) return;
        if (Math.random() < 0.48) {
          const now = this.ctx.currentTime;
          const popSrc = this.ctx.createBufferSource();
          popSrc.buffer = this.noiseBuffer;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.10 + Math.random() * 0.24, now + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.03);
          popSrc.connect(g).connect(crackleBus);
          popSrc.onended = () => this._safeDisconnect([popSrc, g]);
          popSrc.start(now, Math.random() * 2.5, 0.07);
        }
      }, 170));

      // 2. Soft Winter Wind
      const windGain = ctx.createGain();
      windGain.gain.value = this.ambLevels.wind * 0.18;
      windGain.connect(this.limiter);
      this.ambGains.wind = windGain;

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 440;
      windFilter.Q.value = 2.8;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.14;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 190;
      windLfo.connect(windLfoGain).connect(windFilter.frequency);
      windSrc.connect(windFilter).connect(windGain);
      windSrc.start();
      windLfo.start();

      // 3. Vinyl Warmth (shared filter + clean onended disconnect)
      const vinylGain = ctx.createGain();
      vinylGain.gain.value = this.ambLevels.vinyl * 0.12;
      vinylGain.connect(this.limiter);
      this.ambGains.vinyl = vinylGain;

      const hissSrc = ctx.createBufferSource();
      hissSrc.buffer = this.noiseBuffer;
      hissSrc.loop = true;
      const hissBp = ctx.createBiquadFilter();
      hissBp.type = 'bandpass';
      hissBp.frequency.value = 2600;
      hissBp.Q.value = 0.8;
      const hissLvl = ctx.createGain();
      hissLvl.gain.value = 0.12;
      hissSrc.connect(hissBp).connect(hissLvl).connect(vinylGain);
      hissSrc.start();

      const dustBus = ctx.createBiquadFilter();
      dustBus.type = 'bandpass';
      dustBus.frequency.value = 3400;
      dustBus.Q.value = 1.6;
      dustBus.connect(vinylGain);

      this.ambTimers.push(setInterval(() => {
        if (document.hidden || !this.ctx || this.ctx.state !== 'running' || this.ambLevels.vinyl <= 0.01) return;
        if (Math.random() < 0.30) {
          const now = this.ctx.currentTime;
          const dust = this.ctx.createBufferSource();
          dust.buffer = this.noiseBuffer;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.22 + Math.random() * 0.28, now + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
          dust.connect(g).connect(dustBus);
          dust.onended = () => this._safeDisconnect([dust, g]);
          dust.start(now, Math.random() * 2.5, 0.02);
        }
      }, 220));

      // 4. Sleigh Bells
      const bellGain = ctx.createGain();
      bellGain.gain.value = this.ambLevels.bell * 0.22;
      bellGain.connect(this.limiter);
      this.ambGains.bell = bellGain;

      this.ambTimers.push(setInterval(() => {
        if (document.hidden || !this.ctx || this.ctx.state !== 'running' || this.ambLevels.bell <= 0.01) return;
        if (Math.random() < 0.36) {
          this._triggerSleighBurst(this.ctx.currentTime, bellGain, 0.22 + Math.random() * 0.16);
        }
      }, 1300));
    }

    setVolume(v) {
      this.masterVolume = v;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.03);
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.03);
      }
    }

    setStyle(styleId) {
      this.currentStyle = styleId;
      const cfg = STYLES[styleId];
      if (this.ctx && this.masterFilter && this.reverbWet) {
        const now = this.ctx.currentTime;
        this.masterFilter.frequency.setTargetAtTime(cfg.masterCutoff, now, 0.12);
        this.reverbWet.gain.setTargetAtTime(cfg.reverbWet * 0.72, now, 0.12);
      }
    }

    setAmbience(layer, value01) {
      this.ambLevels[layer] = value01;
      if (!this.ctx || !this.ambGains[layer]) return;
      const mult = { fire: 0.32, wind: 0.18, vinyl: 0.12, bell: 0.22 }[layer];
      this.ambGains[layer].gain.setTargetAtTime(value01 * mult, this.ctx.currentTime, 0.06);
    }

    playMelodyNote(time, midi, durSec, vel = 0.85, pass = 0) {
      if (!this.ctx) return;
      const style = this.currentStyle;
      const freq = midiToFreq(midi);
      const safeDur = Math.max(0.08, durSec);

      if (style === 'jazz') {
        this._voiceRhodes(time, freq, safeDur, vel * 0.22, false);
        if (pass === 1) this._voiceCelesta(time, freq * 2, Math.min(safeDur, 0.85), vel * 0.045);
      } else if (style === 'party') {
        this._voiceBrightPiano(time, freq, safeDur, vel * 0.20);
        this._voiceCelesta(time, freq * 2, Math.min(safeDur, 0.65), vel * 0.055);
      } else if (style === 'musicbox') {
        this._voiceCelesta(time, freq * (pass === 1 ? 2 : 1), Math.max(safeDur, 0.8), vel * 0.20);
        if (pass === 0) this._voiceCelesta(time, freq * 2, Math.min(safeDur, 0.65), vel * 0.06);
      } else if (style === 'lofi') {
        this._voiceRhodes(time, freq, safeDur, vel * 0.22, true, Math.sin(time * 2.1) * 6);
      }
    }

    playChord(time, chordObj, durSec) {
      if (!this.ctx) return;
      const style = this.currentStyle;
      const notes = chordObj.notes;
      const safeDur = Math.max(0.2, durSec);

      if (style === 'musicbox') {
        notes.forEach((m, idx) => {
          this._voiceHarp(time + idx * 0.085, midiToFreq(m), Math.min(safeDur, 1.4), 0.075);
        });
        this._voicePadNote(time, midiToFreq(chordObj.root), safeDur, 0.055);
      } else if (style === 'jazz') {
        notes.forEach((m, idx) => {
          this._voiceRhodes(time + idx * 0.018, midiToFreq(m), Math.min(safeDur, 1.2), 0.055, false);
        });
        // Warm 2-note pad bed (clean & airy, avoids oscillator buildup)
        this._voicePadNote(time, midiToFreq(notes[0] - 12), safeDur, 0.032);
        if (notes[2]) this._voicePadNote(time, midiToFreq(notes[2] - 12), safeDur, 0.026);
      } else if (style === 'party') {
        notes.forEach((m) => {
          this._voiceBrightPiano(time, midiToFreq(m), Math.min(safeDur * 0.82, 1.0), 0.052);
        });
        this._voicePadNote(time, midiToFreq(notes[0]), safeDur, 0.026);
        if (notes[2]) this._voicePadNote(time, midiToFreq(notes[2]), safeDur, 0.022);
      } else if (style === 'lofi') {
        notes.forEach((m, idx) => {
          this._voiceRhodes(time + idx * 0.025, midiToFreq(m), safeDur * 0.92, 0.058, true, (idx - 1) * 4);
        });
      }
    }

    playBass(time, midi, durSec) {
      if (!this.ctx || this.currentStyle === 'musicbox') return;
      const ctx = this.ctx;
      const safeDur = Math.max(0.15, durSec);
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const subGain = ctx.createGain();

      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      sub.frequency.setValueAtTime(freq * 0.5, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.currentStyle === 'lofi' ? 280 : 460, time);

      const amp = this.currentStyle === 'party' ? 0.14 : 0.125;
      const midAt = time + Math.max(0.04, Math.min(0.25, safeDur * 0.5));
      const endAt = Math.max(midAt + 0.04, time + safeDur + 0.05);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.018);
      gain.gain.exponentialRampToValueAtTime(amp * 0.55, midAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      subGain.gain.value = 0.42;

      osc.connect(filter);
      sub.connect(subGain).connect(filter);
      filter.connect(gain).connect(this.musicGain);

      osc.onended = () => this._safeDisconnect([osc, sub, subGain, filter, gain]);
      osc.start(time);
      sub.start(time);
      osc.stop(endAt + 0.02);
      sub.stop(endAt + 0.02);
    }

    playBeatPercussion(time, beatInBar, beatsPerBar) {
      if (!this.ctx || this.currentStyle === 'musicbox') return;

      if (this.currentStyle === 'jazz') {
        const isAccent = beatsPerBar === 4 ? (beatInBar === 1 || beatInBar === 3) : (beatInBar === 1 || beatInBar === 2);
        this._triggerBrush(time, isAccent ? 0.042 : 0.02, isAccent ? 0.08 : 0.048);
        if (beatInBar === 0) this._triggerSoftKick(time, 0.075);
      } else if (this.currentStyle === 'party') {
        this._triggerSleighBurst(time, this.musicGain, beatInBar === 0 ? 0.068 : 0.044);
        if (beatInBar === 0 || (beatsPerBar === 4 && beatInBar === 2)) {
          this._triggerSoftKick(time, 0.12);
        } else {
          this._triggerBrush(time, 0.038, 0.055);
        }
      } else if (this.currentStyle === 'lofi') {
        if (beatInBar === 0) {
          this._triggerSoftKick(time, 0.13);
        } else if ((beatsPerBar === 4 && beatInBar === 2) || (beatsPerBar === 3 && beatInBar === 1)) {
          this._triggerBrush(time, 0.048, 0.09, 1600);
        } else {
          this._triggerBrush(time, 0.018, 0.04, 3200);
        }
      }
    }

    _voiceRhodes(time, freq, dur, amp, warmLofi = false, detuneCents = 0) {
      const ctx = this.ctx;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 2, time);
      if (detuneCents) {
        osc1.detune.setValueAtTime(detuneCents, time);
        osc2.detune.setValueAtTime(detuneCents, time);
      }

      const ovEnd = time + Math.max(0.05, Math.min(0.35, dur));
      overtoneGain.gain.setValueAtTime(warmLofi ? 0.14 : 0.22, time);
      overtoneGain.gain.exponentialRampToValueAtTime(0.02, ovEnd);

      const decayAt = time + Math.max(0.04, Math.min(0.45, dur * 0.65));
      const endAt = Math.max(decayAt + 0.05, time + dur + 0.20);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(warmLofi ? 1500 : 2700, time);
      filter.frequency.exponentialRampToValueAtTime(warmLofi ? 680 : 1150, endAt);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * 0.48), decayAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc1.connect(filter);
      osc2.connect(overtoneGain).connect(filter);
      filter.connect(gain).connect(this.musicGain);

      osc1.onended = () => this._safeDisconnect([osc1, osc2, overtoneGain, filter, gain]);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(endAt + 0.02);
      osc2.stop(endAt + 0.02);
    }

    _voiceBrightPiano(time, freq, dur, amp) {
      const ctx = this.ctx;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const sawGain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time);
      osc2.detune.setValueAtTime(3.2, time);

      sawGain.gain.value = 0.22;

      const decayAt = time + Math.max(0.04, Math.min(0.35, dur * 0.6));
      const endAt = Math.max(decayAt + 0.05, time + dur + 0.16);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, time);
      filter.frequency.exponentialRampToValueAtTime(1050, Math.min(endAt, time + 0.9));

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * 0.42), decayAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc1.connect(filter);
      osc2.connect(sawGain).connect(filter);
      filter.connect(gain).connect(this.musicGain);

      osc1.onended = () => this._safeDisconnect([osc1, osc2, sawGain, filter, gain]);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(endAt + 0.02);
      osc2.stop(endAt + 0.02);
    }

    _voiceCelesta(time, freq, dur, amp) {
      const ctx = this.ctx;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const bellGain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 4, time);

      bellGain.gain.setValueAtTime(0.16, time);
      bellGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

      const tail = Math.max(0.25, Math.min(dur + 0.5, 1.65));
      const endAt = time + tail;

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc1.connect(gain);
      osc2.connect(bellGain).connect(gain);
      gain.connect(this.musicGain);

      osc1.onended = () => this._safeDisconnect([osc1, osc2, bellGain, gain]);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(endAt + 0.02);
      osc2.stop(endAt + 0.02);
    }

    _voiceHarp(time, freq, dur, amp) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const endAt = time + Math.max(0.18, dur);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, time);
      filter.frequency.exponentialRampToValueAtTime(620, endAt);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc.connect(filter).connect(gain).connect(this.musicGain);
      osc.onended = () => this._safeDisconnect([osc, filter, gain]);
      osc.start(time);
      osc.stop(endAt + 0.02);
    }

    _voicePadNote(time, freq, dur, amp) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 7, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(760, time);

      const attack = Math.min(0.28, dur * 0.35);
      const holdAt = time + Math.max(attack + 0.05, dur - 0.12);
      const endAt = Math.max(holdAt + 0.15, time + dur + 0.22);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + attack);
      gain.gain.linearRampToValueAtTime(amp * 0.85, holdAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc.connect(filter).connect(gain).connect(this.musicGain);
      osc.onended = () => this._safeDisconnect([osc, filter, gain]);
      osc.start(time);
      osc.stop(endAt + 0.02);
    }

    _triggerSoftKick(time, amp) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(112, time);
      osc.frequency.exponentialRampToValueAtTime(46, time + 0.11);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

      osc.connect(gain).connect(this.musicGain);
      osc.onended = () => this._safeDisconnect([osc, gain]);
      osc.start(time);
      osc.stop(time + 0.18);
    }

    _triggerBrush(time, amp, dur = 0.065, freq = 4200) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, time);
      bp.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      src.connect(bp).connect(gain).connect(this.musicGain);
      src.onended = () => this._safeDisconnect([src, bp, gain]);
      src.start(time, Math.random() * 2, dur + 0.02);
    }

    _triggerSleighBurst(time, dest, amp) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(6200 + Math.random() * 1400, time);
      bp.Q.value = 4.5;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(amp, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

      src.connect(bp).connect(gain).connect(dest);
      src.onended = () => this._safeDisconnect([src, bp, gain]);
      src.start(time, Math.random() * 2, 0.14);
    }
  }

  /* =========================================================================
     4. PLAYER STATE, SCHEDULER & PLAYLIST CONTROLLER
     ========================================================================= */
  const engine = new ChristmasAudioEngine();
  const localAudioEl = document.getElementById('localAudioEl');

  const state = {
    playlist: [...BUILTIN_SONGS],
    currentIndex: 0,
    isPlaying: false,
    shuffle: Boolean(prefs.shuffle),
    repeatMode: prefs.repeatMode === 'one' ? 'one' : 'all',
    style: engine.currentStyle,
    snowEnabled: prefs.snowEnabled !== false,
    theme: prefs.theme === 'light' ? 'light' : 'dark',

    synthBeat: 0,
    lastScheduleTime: 0,
    scheduledMelIdx: 0,
    scheduledChordIdx: 0,
    scheduledBeatInt: -1,
    schedulerTimer: null,
    isTransitioning: false,

    timerEndTs: 0,
    timerInterval: null
  };

  function getCurrentTrack() {
    return state.playlist[state.currentIndex];
  }

  function getEffectiveBpm(track) {
    if (!track || track.type !== 'synth') return 120;
    return track.bpm * STYLES[state.style].tempoMult;
  }

  function getTrackDurationSec(track) {
    if (!track) return 0;
    if (track.type === 'synth') {
      return (track.totalBeats / getEffectiveBpm(track)) * 60;
    }
    return Number.isFinite(track.duration) ? track.duration : 0;
  }

  function getCurrentTimeSec() {
    const track = getCurrentTrack();
    if (!track) return 0;
    if (track.type === 'synth') {
      return (state.synthBeat / getEffectiveBpm(track)) * 60;
    }
    return localAudioEl.currentTime || 0;
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function syncSchedulerIndicesToBeat(track, beat) {
    state.scheduledMelIdx = 0;
    while (state.scheduledMelIdx < track.melody.length && track.melody[state.scheduledMelIdx].time < beat - 0.001) {
      state.scheduledMelIdx++;
    }
    state.scheduledChordIdx = 0;
    while (state.scheduledChordIdx < track.chords.length && track.chords[state.scheduledChordIdx].time < beat - 0.001) {
      state.scheduledChordIdx++;
    }
    state.scheduledBeatInt = Math.floor(beat) - 1;
  }

  function startSynthScheduler() {
    stopSynthScheduler();
    if (!engine.ctx) return;
    state.lastScheduleTime = engine.ctx.currentTime;
    const lookaheadSec = 0.22;

    state.schedulerTimer = setInterval(() => {
      if (!state.isPlaying) return;
      const track = getCurrentTrack();
      if (!track || track.type !== 'synth') return;

      const now = engine.ctx.currentTime;
      const dt = Math.max(0, now - state.lastScheduleTime);
      state.lastScheduleTime = now;

      const bpm = getEffectiveBpm(track);
      const beatsPerSec = bpm / 60;
      const secPerBeat = 60 / bpm;

      // Guard against browser background-tab timer throttling causing dozens of notes to pile up at once!
      if (dt > 0.35) {
        state.synthBeat += dt * beatsPerSec;
        if (state.synthBeat >= track.totalBeats + 1.5 && !state.isTransitioning) {
          state.isTransitioning = true;
          handleTrackEnded();
          return;
        }
        syncSchedulerIndicesToBeat(track, state.synthBeat);
        return;
      }

      state.synthBeat += dt * beatsPerSec;
      const windowEndBeat = state.synthBeat + lookaheadSec * beatsPerSec;
      const swing = STYLES[state.style].swing;

      while (state.scheduledMelIdx < track.melody.length && track.melody[state.scheduledMelIdx].time <= windowEndBeat) {
        const ev = track.melody[state.scheduledMelIdx++];
        let beatOffset = ev.time - state.synthBeat;
        const frac = ev.time % 1;
        if (swing > 0 && Math.abs(frac - 0.5) < 0.05) beatOffset += swing;
        const rawTime = now + beatOffset * secPerBeat;
        if (rawTime < now - 0.05) continue; // Drop stale missed notes cleanly
        engine.playMelodyNote(Math.max(now + 0.005, rawTime), ev.midi, ev.dur * secPerBeat * 0.94, ev.vel, ev.pass);
      }

      while (state.scheduledChordIdx < track.chords.length && track.chords[state.scheduledChordIdx].time <= windowEndBeat) {
        const ch = track.chords[state.scheduledChordIdx++];
        const beatOffset = ch.time - state.synthBeat;
        const rawTime = now + beatOffset * secPerBeat;
        if (rawTime < now - 0.05) continue;
        const playAt = Math.max(now + 0.005, rawTime);
        engine.playChord(playAt, ch, ch.dur * secPerBeat);
        engine.playBass(playAt, ch.root, Math.min(ch.dur, 2) * secPerBeat);
        if (ch.dur >= 3.5) {
          engine.playBass(playAt + 2 * secPerBeat, ch.root + 7, 1.8 * secPerBeat);
        }
      }

      const maxBeatInt = Math.floor(windowEndBeat);
      while (state.scheduledBeatInt < maxBeatInt && state.scheduledBeatInt + 1 < track.totalBeats) {
        state.scheduledBeatInt++;
        const beatNum = state.scheduledBeatInt;
        if (beatNum >= 0) {
          const rawTime = now + (beatNum - state.synthBeat) * secPerBeat;
          if (rawTime < now - 0.05) continue;
          engine.playBeatPercussion(Math.max(now + 0.005, rawTime), beatNum % track.beatsPerBar, track.beatsPerBar);
        }
      }

      if (state.synthBeat >= track.totalBeats + 1.5 && !state.isTransitioning) {
        state.isTransitioning = true;
        handleTrackEnded();
      }
    }, 50);
  }

  // Screen Wake Lock so iPhone / iPad doesn't auto-lock and pause party music
  let wakeLockSentinel = null;
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLockSentinel) {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      }
    } catch {
      // Ignore if battery saver or unsupported browser denies wake lock
    }
  }
  function releaseWakeLock() {
    try {
      if (wakeLockSentinel) {
        wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch {
      wakeLockSentinel = null;
    }
  }

  // Keep scheduler clock clean & re-acquire wake lock when returning to tab
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && engine.ctx && state.isPlaying) {
      if (engine.ctx.state === 'suspended') engine.ctx.resume();
      requestWakeLock();
      const track = getCurrentTrack();
      if (track && track.type === 'synth') {
        state.lastScheduleTime = engine.ctx.currentTime;
        syncSchedulerIndicesToBeat(track, state.synthBeat);
      }
    }
  });

  function stopSynthScheduler() {
    if (state.schedulerTimer) {
      clearInterval(state.schedulerTimer);
      state.schedulerTimer = null;
    }
  }

  function playCurrentTrack(resetPosition = false) {
    engine.init(localAudioEl);
    if (engine.ctx.state === 'suspended') engine.ctx.resume();
    const track = getCurrentTrack();
    if (!track) return;

    state.isTransitioning = false;
    requestWakeLock();

    if (track.type === 'synth') {
      localAudioEl.pause();
      if (resetPosition) state.synthBeat = 0;
      syncSchedulerIndicesToBeat(track, state.synthBeat);
      state.isPlaying = true;
      startSynthScheduler();
    } else {
      stopSynthScheduler();
      if (localAudioEl.src !== track.url) localAudioEl.src = track.url;
      if (resetPosition) localAudioEl.currentTime = 0;
      state.isPlaying = true;
      localAudioEl.play().catch(() => {});
    }
    updateUI();
  }

  function pausePlayback() {
    state.isPlaying = false;
    stopSynthScheduler();
    localAudioEl.pause();
    releaseWakeLock();
    updateUI();
  }

  function togglePlayPause() {
    if (state.isPlaying) pausePlayback();
    else playCurrentTrack(false);
  }

  function selectTrack(index, autoplay = true) {
    if (index < 0 || index >= state.playlist.length) return;
    state.currentIndex = index;
    state.synthBeat = 0;
    localAudioEl.pause();
    if (autoplay) playCurrentTrack(true);
    else updateUI();
  }

  function nextTrack(fromEnded = false) {
    if (!state.playlist.length) return;
    if (fromEnded && state.repeatMode === 'one') {
      playCurrentTrack(true);
      return;
    }
    let nextIdx;
    if (state.shuffle && state.playlist.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * state.playlist.length);
      } while (nextIdx === state.currentIndex);
    } else {
      nextIdx = (state.currentIndex + 1) % state.playlist.length;
    }
    selectTrack(nextIdx, true);
  }

  function prevTrack() {
    if (!state.playlist.length) return;
    if (getCurrentTimeSec() > 3) {
      playCurrentTrack(true);
      return;
    }
    selectTrack((state.currentIndex - 1 + state.playlist.length) % state.playlist.length, true);
  }

  function handleTrackEnded() {
    nextTrack(true);
  }

  localAudioEl.addEventListener('ended', () => {
    if (state.isPlaying) handleTrackEnded();
  });

  localAudioEl.addEventListener('loadedmetadata', () => {
    const track = getCurrentTrack();
    if (track && track.type === 'local') {
      track.duration = localAudioEl.duration;
      renderPlaylist();
      updateProgressUI();
    }
  });

  /* =========================================================================
     5. LOCAL AUDIO UPLOAD (MP3 / WAV / M4A / OGG)
     ========================================================================= */
  function handleAudioFiles(fileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f.name));
    if (!files.length) return;

    const firstNewIdx = state.playlist.length;
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const trackObj = {
        id: 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        type: 'local',
        titleZh: cleanName,
        titleEn: '自訂匯入音訊檔',
        keyDesc: `${(file.size / (1024 * 1024)).toFixed(1)} MB · 本地匯入`,
        url,
        duration: 0
      };
      state.playlist.push(trackObj);

      const probe = new Audio();
      probe.src = url;
      probe.addEventListener('loadedmetadata', () => {
        trackObj.duration = probe.duration;
        renderPlaylist();
      });
    });

    renderPlaylist();
    selectTrack(firstNewIdx, true);
  }

  /* =========================================================================
     6. UI BINDINGS, THEME TOGGLE & RENDERING
     ========================================================================= */
  const el = {
    nowTitle: document.getElementById('nowTitle'),
    nowSubtitle: document.getElementById('nowSubtitle'),
    nowKeyMood: document.getElementById('nowKeyMood'),
    trackSourceLabel: document.getElementById('trackSourceLabel'),
    styleBadgeText: document.getElementById('styleBadgeText'),
    vinylDisc: document.getElementById('vinylDisc'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    playIcon: document.getElementById('playIcon'),
    pauseIcon: document.getElementById('pauseIcon'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    repeatBtn: document.getElementById('repeatBtn'),
    repeatOneTag: document.getElementById('repeatOneTag'),
    seekSlider: document.getElementById('seekSlider'),
    timeCurrent: document.getElementById('timeCurrent'),
    timeTotal: document.getElementById('timeTotal'),
    playStatusHint: document.getElementById('playStatusHint'),
    volumeSlider: document.getElementById('volumeSlider'),
    volumeReadout: document.getElementById('volumeReadout'),
    muteBtn: document.getElementById('muteBtn'),
    volHighIcon: document.getElementById('volHighIcon'),
    volMuteIcon: document.getElementById('volMuteIcon'),
    playlistContainer: document.getElementById('playlistContainer'),
    playlistMeta: document.getElementById('playlistMeta'),
    playlistDropZone: document.getElementById('playlistDropZone'),
    fileInput: document.getElementById('fileInput'),
    importBtn: document.getElementById('importBtn'),
    importBtnFooter: document.getElementById('importBtnFooter'),
    partyMixStartBtn: document.getElementById('partyMixStartBtn'),
    timerSelect: document.getElementById('timerSelect'),
    timerCountdown: document.getElementById('timerCountdown'),
    snowToggleBtn: document.getElementById('snowToggleBtn'),
    snowToggleLabel: document.getElementById('snowToggleLabel'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    sunIcon: document.getElementById('sunIcon'),
    moonIcon: document.getElementById('moonIcon'),
    ambFireSlider: document.getElementById('ambFireSlider'),
    ambWindSlider: document.getElementById('ambWindSlider'),
    ambVinylSlider: document.getElementById('ambVinylSlider'),
    ambBellSlider: document.getElementById('ambBellSlider'),
    ambFireVal: document.getElementById('ambFireVal'),
    ambWindVal: document.getElementById('ambWindVal'),
    ambVinylVal: document.getElementById('ambVinylVal'),
    ambBellVal: document.getElementById('ambBellVal'),
    presetCozyBtn: document.getElementById('presetCozyBtn'),
    presetFestiveBtn: document.getElementById('presetFestiveBtn'),
    presetMuteAmbBtn: document.getElementById('presetMuteAmbBtn'),
    partyTvBtn: document.getElementById('partyTvBtn'),
    partyTvOverlay: document.getElementById('partyTvOverlay'),
    exitTvBtn: document.getElementById('exitTvBtn'),
    tvClock: document.getElementById('tvClock'),
    tvGreeting: document.getElementById('tvGreeting'),
    tvTrackTitle: document.getElementById('tvTrackTitle'),
    tvStyleLabel: document.getElementById('tvStyleLabel'),
    tvPlayPauseBtn: document.getElementById('tvPlayPauseBtn'),
    tvPlayIcon: document.getElementById('tvPlayIcon'),
    tvPauseIcon: document.getElementById('tvPauseIcon'),
    tvPrevBtn: document.getElementById('tvPrevBtn'),
    tvNextBtn: document.getElementById('tvNextBtn'),
    tvTimeCurrent: document.getElementById('tvTimeCurrent'),
    tvTimeTotal: document.getElementById('tvTimeTotal'),
    tvProgressBar: document.getElementById('tvProgressBar')
  };

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#f7f3eb' : '#111614');
    el.sunIcon.classList.toggle('hidden', theme === 'light');
    el.moonIcon.classList.toggle('hidden', theme !== 'light');
    savePrefs({ theme });
  }

  el.themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // Restore saved greeting & slider values
  if (prefs.greeting) el.tvGreeting.textContent = prefs.greeting;
  el.tvGreeting.addEventListener('input', () => {
    savePrefs({ greeting: el.tvGreeting.textContent.trim() || '聖誕派對快樂！' });
  });

  const initVol = Math.round(engine.masterVolume * 100);
  el.volumeSlider.value = initVol;
  el.volumeReadout.textContent = `${initVol}%`;

  const initAmb = {
    fire: Math.round(engine.ambLevels.fire * 100),
    wind: Math.round(engine.ambLevels.wind * 100),
    vinyl: Math.round(engine.ambLevels.vinyl * 100),
    bell: Math.round(engine.ambLevels.bell * 100)
  };
  el.ambFireSlider.value = initAmb.fire;
  el.ambWindSlider.value = initAmb.wind;
  el.ambVinylSlider.value = initAmb.vinyl;
  el.ambBellSlider.value = initAmb.bell;
  el.ambFireVal.textContent = `${initAmb.fire}%`;
  el.ambWindVal.textContent = `${initAmb.wind}%`;
  el.ambVinylVal.textContent = `${initAmb.vinyl}%`;
  el.ambBellVal.textContent = `${initAmb.bell}%`;
  el.snowToggleLabel.textContent = state.snowEnabled ? '飄雪：開' : '飄雪：關';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateStyleCards() {
    document.querySelectorAll('.style-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.style === state.style);
    });
    el.styleBadgeText.textContent = STYLES[state.style].badge;
    el.tvStyleLabel.textContent = `Now Playing · ${STYLES[state.style].nameZh}`;
  }

  function renderPlaylist() {
    el.playlistMeta.textContent = `共 ${state.playlist.length} 首歌曲 · 可拖放 MP3 / WAV 加入`;
    el.playlistContainer.innerHTML = '';

    state.playlist.forEach((track, idx) => {
      const isActive = idx === state.currentIndex;
      const durText = formatTime(getTrackDurationSec(track));

      const row = document.createElement('div');
      row.className = `track-row${isActive ? ' is-active' : ''}`;

      const left = document.createElement('div');
      left.className = 'track-row-idx mono-num';
      if (isActive) {
        left.innerHTML = `<div class="eq-bars${state.isPlaying ? '' : ' is-paused'}"><span></span><span></span><span></span></div>`;
      } else {
        left.textContent = String(idx + 1).padStart(2, '0');
      }

      const info = document.createElement('div');
      info.className = 'track-row-info';
      info.innerHTML = `
        <div class="track-row-zh">${escapeHtml(track.titleZh)}</div>
        <div class="track-row-en">${escapeHtml(track.titleEn)}</div>
      `;

      const right = document.createElement('div');
      right.className = 'track-row-right mono-num';
      const durSpan = document.createElement('span');
      durSpan.textContent = durText;
      right.appendChild(durSpan);

      if (track.type === 'local') {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'delete-track-btn';
        delBtn.title = '移除匯入曲目';
        delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          URL.revokeObjectURL(track.url);
          state.playlist.splice(idx, 1);
          if (idx < state.currentIndex) state.currentIndex--;
          else if (idx === state.currentIndex) {
            state.currentIndex = Math.min(state.currentIndex, state.playlist.length - 1);
            playCurrentTrack(true);
          }
          renderPlaylist();
          updateUI();
        });
        right.appendChild(delBtn);
      }

      row.appendChild(left);
      row.appendChild(info);
      row.appendChild(right);

      row.addEventListener('click', () => {
        if (idx === state.currentIndex && state.isPlaying) pausePlayback();
        else selectTrack(idx, true);
      });

      el.playlistContainer.appendChild(row);
    });
  }

  function updateUI() {
    const track = getCurrentTrack();
    if (track) {
      el.nowTitle.textContent = track.titleZh;
      el.nowSubtitle.textContent = track.type === 'synth' ? `${track.titleEn} · Traditional` : track.titleEn;
      el.nowKeyMood.textContent = track.keyDesc;
      el.trackSourceLabel.textContent = `${track.type === 'synth' ? '精選聖誕編曲' : '本地匯入歌曲'} · ${String(state.currentIndex + 1).padStart(2, '0')} / ${String(state.playlist.length).padStart(2, '0')}`;
      el.tvTrackTitle.textContent = track.type === 'synth' ? `${track.titleZh} · ${track.titleEn}` : track.titleZh;
      document.title = state.isPlaying ? `▶ ${track.titleZh} · Noël Lounge` : 'Noël Lounge · 聖誕派對背景音樂電台';
    }

    el.playIcon.classList.toggle('hidden', state.isPlaying);
    el.pauseIcon.classList.toggle('hidden', !state.isPlaying);
    el.tvPlayIcon.classList.toggle('hidden', state.isPlaying);
    el.tvPauseIcon.classList.toggle('hidden', !state.isPlaying);
    el.vinylDisc.classList.toggle('is-playing', state.isPlaying);
    el.playStatusHint.textContent = state.isPlaying ? '派對背景音樂播放中' : '已暫停 · 按播放鍵繼續';

    el.shuffleBtn.classList.toggle('is-active', state.shuffle);
    el.shuffleBtn.classList.toggle('muted', !state.shuffle);
    el.repeatOneTag.classList.toggle('hidden', state.repeatMode !== 'one');

    el.volHighIcon.classList.toggle('hidden', engine.muted);
    el.volMuteIcon.classList.toggle('hidden', !engine.muted);

    updateStyleCards();
    renderPlaylist();
    updateProgressUI();
  }

  let isDraggingSeek = false;
  function updateProgressUI() {
    const track = getCurrentTrack();
    if (!track) return;
    const dur = getTrackDurationSec(track);
    const cur = Math.min(getCurrentTimeSec(), dur);
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;

    if (!isDraggingSeek) el.seekSlider.value = Math.round(pct * 10);
    const curStr = formatTime(cur);
    const durStr = formatTime(dur);
    el.timeCurrent.textContent = curStr;
    el.timeTotal.textContent = durStr;
    el.tvTimeCurrent.textContent = curStr;
    el.tvTimeTotal.textContent = durStr;
    el.tvProgressBar.style.width = `${pct}%`;
  }
  setInterval(updateProgressUI, 200);

  // Events
  el.playPauseBtn.addEventListener('click', togglePlayPause);
  el.tvPlayPauseBtn.addEventListener('click', togglePlayPause);
  el.nextBtn.addEventListener('click', () => nextTrack(false));
  el.tvNextBtn.addEventListener('click', () => nextTrack(false));
  el.prevBtn.addEventListener('click', prevTrack);
  el.tvPrevBtn.addEventListener('click', prevTrack);

  el.shuffleBtn.addEventListener('click', () => {
    state.shuffle = !state.shuffle;
    savePrefs({ shuffle: state.shuffle });
    updateUI();
  });

  el.repeatBtn.addEventListener('click', () => {
    state.repeatMode = state.repeatMode === 'all' ? 'one' : 'all';
    savePrefs({ repeatMode: state.repeatMode });
    updateUI();
  });

  el.partyMixStartBtn.addEventListener('click', () => {
    state.shuffle = true;
    savePrefs({ shuffle: true });
    selectTrack(Math.floor(Math.random() * state.playlist.length), true);
  });

  el.seekSlider.addEventListener('input', () => {
    isDraggingSeek = true;
    const track = getCurrentTrack();
    if (!track) return;
    el.timeCurrent.textContent = formatTime((el.seekSlider.value / 1000) * getTrackDurationSec(track));
  });

  el.seekSlider.addEventListener('change', () => {
    isDraggingSeek = false;
    const track = getCurrentTrack();
    if (!track) return;
    const frac = el.seekSlider.value / 1000;
    if (track.type === 'synth') {
      state.synthBeat = frac * track.totalBeats;
      syncSchedulerIndicesToBeat(track, state.synthBeat);
    } else {
      const dur = getTrackDurationSec(track);
      if (dur > 0) localAudioEl.currentTime = frac * dur;
    }
    updateProgressUI();
  });

  el.volumeSlider.addEventListener('input', () => {
    const val = Number(el.volumeSlider.value);
    el.volumeReadout.textContent = `${val}%`;
    if (val > 0 && engine.muted) {
      engine.setMuted(false);
      el.volHighIcon.classList.remove('hidden');
      el.volMuteIcon.classList.add('hidden');
    }
    engine.setVolume(val / 100);
    savePrefs({ volume: val });
  });

  el.muteBtn.addEventListener('click', () => {
    engine.init(localAudioEl);
    engine.setMuted(!engine.muted);
    updateUI();
  });

  document.querySelectorAll('.style-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.style = card.dataset.style;
      engine.setStyle(state.style);
      savePrefs({ style: state.style });
      updateUI();
    });
  });

  function setAmbienceUI(fire, wind, vinyl, bell) {
    el.ambFireSlider.value = fire;
    el.ambWindSlider.value = wind;
    el.ambVinylSlider.value = vinyl;
    el.ambBellSlider.value = bell;
    el.ambFireVal.textContent = `${fire}%`;
    el.ambWindVal.textContent = `${wind}%`;
    el.ambVinylVal.textContent = `${vinyl}%`;
    el.ambBellVal.textContent = `${bell}%`;
    engine.setAmbience('fire', fire / 100);
    engine.setAmbience('wind', wind / 100);
    engine.setAmbience('vinyl', vinyl / 100);
    engine.setAmbience('bell', bell / 100);
    savePrefs({ ambFire: fire, ambWind: wind, ambVinyl: vinyl, ambBell: bell });
  }

  el.ambFireSlider.addEventListener('input', () => {
    engine.init(localAudioEl);
    const v = Number(el.ambFireSlider.value);
    el.ambFireVal.textContent = `${v}%`;
    engine.setAmbience('fire', v / 100);
    savePrefs({ ambFire: v });
  });
  el.ambWindSlider.addEventListener('input', () => {
    engine.init(localAudioEl);
    const v = Number(el.ambWindSlider.value);
    el.ambWindVal.textContent = `${v}%`;
    engine.setAmbience('wind', v / 100);
    savePrefs({ ambWind: v });
  });
  el.ambVinylSlider.addEventListener('input', () => {
    engine.init(localAudioEl);
    const v = Number(el.ambVinylSlider.value);
    el.ambVinylVal.textContent = `${v}%`;
    engine.setAmbience('vinyl', v / 100);
    savePrefs({ ambVinyl: v });
  });
  el.ambBellSlider.addEventListener('input', () => {
    engine.init(localAudioEl);
    const v = Number(el.ambBellSlider.value);
    el.ambBellVal.textContent = `${v}%`;
    engine.setAmbience('bell', v / 100);
    savePrefs({ ambBell: v });
  });

  el.presetCozyBtn.addEventListener('click', () => { engine.init(localAudioEl); setAmbienceUI(45, 22, 15, 0); });
  el.presetFestiveBtn.addEventListener('click', () => { engine.init(localAudioEl); setAmbienceUI(20, 0, 35, 30); });
  el.presetMuteAmbBtn.addEventListener('click', () => { setAmbienceUI(0, 0, 0, 0); });

  el.importBtn.addEventListener('click', () => el.fileInput.click());
  el.importBtnFooter.addEventListener('click', () => el.fileInput.click());
  el.fileInput.addEventListener('change', (e) => {
    handleAudioFiles(e.target.files);
    el.fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    el.playlistDropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      el.playlistDropZone.classList.add('drop-active');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    el.playlistDropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      el.playlistDropZone.classList.remove('drop-active');
    });
  });
  el.playlistDropZone.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.files) handleAudioFiles(e.dataTransfer.files);
  });

  // Sleep Timer
  el.timerSelect.addEventListener('change', () => {
    const mins = Number(el.timerSelect.value);
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    if (mins <= 0) {
      state.timerEndTs = 0;
      el.timerCountdown.classList.add('hidden');
      return;
    }
    state.timerEndTs = Date.now() + mins * 60 * 1000;
    el.timerCountdown.classList.remove('hidden');
    const tick = () => {
      const remSec = Math.max(0, Math.ceil((state.timerEndTs - Date.now()) / 1000));
      const m = Math.floor(remSec / 60);
      const s = remSec % 60;
      el.timerCountdown.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
      if (remSec <= 0) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
        el.timerSelect.value = '0';
        el.timerCountdown.classList.add('hidden');
        pausePlayback();
      }
    };
    tick();
    state.timerInterval = setInterval(tick, 1000);
  });

  el.snowToggleBtn.addEventListener('click', () => {
    state.snowEnabled = !state.snowEnabled;
    el.snowToggleLabel.textContent = state.snowEnabled ? '飄雪：開' : '飄雪：關';
    savePrefs({ snowEnabled: state.snowEnabled });
  });

  // Party TV Mode
  function openPartyTv() {
    el.partyTvOverlay.classList.remove('hidden');
    resizeCanvases();
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  function closePartyTv() {
    el.partyTvOverlay.classList.add('hidden');
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  el.partyTvBtn.addEventListener('click', openPartyTv);
  el.exitTvBtn.addEventListener('click', closePartyTv);

  function updateTvClock() {
    const now = new Date();
    el.tvClock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  updateTvClock();
  setInterval(updateTvClock, 5000);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.isContentEditable || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key === 'ArrowRight') {
      nextTrack(false);
    } else if (e.key === 'ArrowLeft') {
      prevTrack();
    } else if (e.key === 'm' || e.key === 'M') {
      engine.init(localAudioEl);
      engine.setMuted(!engine.muted);
      updateUI();
    } else if (e.key === 'f' || e.key === 'F') {
      if (el.partyTvOverlay.classList.contains('hidden')) openPartyTv();
      else closePartyTv();
    } else if (e.key === 'Escape' && !el.partyTvOverlay.classList.contains('hidden')) {
      closePartyTv();
    }
  });

  /* =========================================================================
     7. SNOWFALL & REAL-TIME AUDIO VISUALIZER CANVAS
     ========================================================================= */
  const stageCanvas = document.getElementById('stageCanvas');
  const stageCtx = stageCanvas.getContext('2d');
  const tvCanvas = document.getElementById('tvCanvas');
  const tvCtx = tvCanvas.getContext('2d');

  let stageFlakes = [];
  let tvFlakes = [];
  let freqData = new Uint8Array(64);

  function createFlakes(count, w, h) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.6,
        vy: 0.35 + Math.random() * 0.8,
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.28 + Math.random() * 0.5
      });
    }
    return arr;
  }

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sRect = stageCanvas.parentElement.getBoundingClientRect();
    stageCanvas.width = Math.max(1, Math.floor(sRect.width * dpr));
    stageCanvas.height = Math.max(1, Math.floor(sRect.height * dpr));
    stageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stageFlakes = createFlakes(38, sRect.width, sRect.height);

    if (!el.partyTvOverlay.classList.contains('hidden')) {
      const tw = window.innerWidth;
      const th = window.innerHeight;
      tvCanvas.width = Math.floor(tw * dpr);
      tvCanvas.height = Math.floor(th * dpr);
      tvCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tvFlakes = createFlakes(85, tw, th);
    }
  }

  window.addEventListener('resize', resizeCanvases);

  function animateVisuals(ts) {
    const t = ts * 0.001;
    const isLight = state.theme === 'light';

    if (engine.analyser && state.isPlaying) {
      if (freqData.length !== engine.analyser.frequencyBinCount) {
        freqData = new Uint8Array(engine.analyser.frequencyBinCount);
      }
      engine.analyser.getByteFrequencyData(freqData);
    } else {
      for (let i = 0; i < freqData.length; i++) {
        freqData[i] = Math.max(0, freqData[i] * 0.9);
      }
    }

    const sw = stageCanvas.parentElement.clientWidth;
    const sh = stageCanvas.parentElement.clientHeight;
    stageCtx.clearRect(0, 0, sw, sh);

    const glow = stageCtx.createRadialGradient(sw * 0.28, sh * 0.56, 10, sw * 0.28, sh * 0.56, sw * 0.45);
    if (isLight) {
      glow.addColorStop(0, 'rgba(179, 128, 42, 0.14)');
      glow.addColorStop(0.6, 'rgba(184, 50, 48, 0.05)');
      glow.addColorStop(1, 'rgba(179, 128, 42, 0)');
    } else {
      glow.addColorStop(0, 'rgba(214, 164, 78, 0.18)');
      glow.addColorStop(0.55, 'rgba(46, 114, 84, 0.13)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    stageCtx.fillStyle = glow;
    stageCtx.fillRect(0, 0, sw, sh);

    const bars = 38;
    const barW = sw / bars;
    for (let i = 0; i < bars; i++) {
      const val = freqData[Math.floor((i / bars) * 28)] || 0;
      const idleWave = state.isPlaying ? 4 : (Math.sin(t * 1.4 + i * 0.35) * 2 + 3);
      const h = Math.max(idleWave, (val / 255) * (sh * 0.28));
      const alpha = isLight ? 0.22 : 0.30;
      stageCtx.fillStyle = i % 2 === 0 ? `rgba(214, 164, 78, ${alpha})` : `rgba(201, 63, 59, ${alpha * 0.9})`;
      const x = i * barW + barW * 0.18;
      const w = Math.max(2, barW * 0.64);
      stageCtx.beginPath();
      stageCtx.roundRect(x, sh - h, w, h, [3, 3, 0, 0]);
      stageCtx.fill();
    }

    if (state.snowEnabled) {
      stageFlakes.forEach((f) => {
        f.y += f.vy;
        f.x += f.vx + Math.sin(t + f.phase) * 0.25;
        if (f.y > sh + 6) { f.y = -6; f.x = Math.random() * sw; }
        if (f.x < -6) f.x = sw + 6;
        if (f.x > sw + 6) f.x = -6;
        stageCtx.beginPath();
        stageCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        stageCtx.fillStyle = isLight
          ? `rgba(179, 128, 42, ${f.alpha * 0.42})`
          : `rgba(255, 248, 236, ${f.alpha * 0.55})`;
        stageCtx.fill();
      });
    }

    if (!el.partyTvOverlay.classList.contains('hidden')) {
      const tw = window.innerWidth;
      const th = window.innerHeight;
      tvCtx.clearRect(0, 0, tw, th);

      const bokehPts = [
        { x: tw * 0.16, y: th * 0.25, r: 95, col: 'rgba(227, 185, 110, 0.08)' },
        { x: tw * 0.84, y: th * 0.30, r: 125, col: 'rgba(201, 63, 59, 0.08)' },
        { x: tw * 0.50, y: th * 0.78, r: 145, col: 'rgba(227, 185, 110, 0.06)' }
      ];
      bokehPts.forEach((b, idx) => {
        const pulse = 1 + Math.sin(t * 0.7 + idx * 2) * 0.08;
        const g = tvCtx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r * pulse);
        g.addColorStop(0, b.col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        tvCtx.fillStyle = g;
        tvCtx.beginPath();
        tvCtx.arc(b.x, b.y, b.r * pulse, 0, Math.PI * 2);
        tvCtx.fill();
      });

      const tvBars = 56;
      const tbw = tw / tvBars;
      for (let i = 0; i < tvBars; i++) {
        const val = freqData[Math.floor((i / tvBars) * 32)] || 0;
        const h = Math.max(3, (val / 255) * (th * 0.18));
        tvCtx.fillStyle = 'rgba(227, 185, 110, 0.18)';
        tvCtx.beginPath();
        tvCtx.roundRect(i * tbw + 2, th - h, Math.max(2, tbw - 4), h, [4, 4, 0, 0]);
        tvCtx.fill();
      }

      if (state.snowEnabled) {
        tvFlakes.forEach((f) => {
          f.y += f.vy * 1.1;
          f.x += f.vx + Math.sin(t * 0.8 + f.phase) * 0.35;
          if (f.y > th + 8) { f.y = -8; f.x = Math.random() * tw; }
          if (f.x < -8) f.x = tw + 8;
          if (f.x > tw + 8) f.x = -8;
          tvCtx.beginPath();
          tvCtx.arc(f.x, f.y, f.r * 1.15, 0, Math.PI * 2);
          tvCtx.fillStyle = `rgba(255, 248, 236, ${f.alpha * 0.65})`;
          tvCtx.fill();
        });
      }
    }

    requestAnimationFrame(animateVisuals);
  }

  // Initialize
  applyTheme(state.theme);
  resizeCanvases();
  updateUI();
  requestAnimationFrame(animateVisuals);
})();
