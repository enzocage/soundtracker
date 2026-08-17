/**
 * Amiga Paula 8364 Sound Chip & Low-Pass Filter Emulation
 * 4-Channel hardware mixer, PAL/NTSC clock calculations,
 * stereo panning (Left: Ch0, Ch3 / Right: Ch1, Ch2),
 * 8-bit signed PCM sample playback, accurate looping, finetune tables, and volume scaling.
 */

export const AMIGA_PAL_CLOCK = 3546895; // Hz (PAL color clock: 3.546895 MHz)
export const AMIGA_NTSC_CLOCK = 3579545; // Hz (NTSC color clock: 3.579545 MHz)

// Standard Amiga ProTracker / Soundtracker Finetune Period Tables (Tuning 0 to 15)
// Tuning 0: Standard (856 for C-1, 428 for C-2 = 8287 Hz PAL / 8363 Hz NTSC, 214 for C-3)
export const PROTRACKER_PERIOD_TABLES = [
  // Tuning 0
  [
    1712,1616,1524,1440,1356,1280,1208,1140,1076,1016,960,906,
    856,808,762,720,678,640,604,570,538,508,480,453,
    428,404,381,360,339,320,302,285,269,254,240,226,
    214,202,190,180,170,160,151,143,135,127,120,113,
    107,101,95,90,85,80,75,71,67,63,60,56,
    53,50,47,45,42,40,37,35,33,31,30,28
  ],
  // Tuning 1
  [
    1700,1604,1514,1428,1348,1272,1200,1132,1068,1008,952,898,
    850,802,757,714,674,636,600,566,534,504,476,449,
    425,401,378,357,337,318,300,283,267,252,238,224,
    212,200,189,178,168,159,150,141,133,126,119,112,
    106,100,94,89,84,79,75,70,66,63,59,56,
    53,50,47,44,42,39,37,35,33,31,29,28
  ],
  // Tuning 2
  [
    1688,1592,1502,1418,1338,1264,1192,1124,1062,1002,946,892,
    844,796,751,709,669,632,596,562,531,501,473,446,
    422,398,375,354,334,316,298,281,265,250,236,223,
    211,199,187,177,167,158,149,140,132,125,118,111,
    105,99,93,88,83,79,74,70,66,62,59,55,
    52,49,46,44,41,39,37,35,33,31,29,27
  ],
  // Tuning 3
  [
    1676,1582,1492,1408,1330,1256,1184,1118,1054,996,940,886,
    838,791,746,704,665,628,592,559,527,498,470,443,
    419,395,373,352,332,314,296,279,263,249,235,221,
    209,197,186,176,166,157,148,139,131,124,117,110,
    104,98,93,88,83,78,74,69,65,62,58,55,
    52,49,46,44,41,39,37,34,32,31,29,27
  ],
  // Tuning 4
  [
    1664,1570,1482,1398,1320,1246,1176,1110,1048,990,934,880,
    832,785,741,699,660,623,588,555,524,495,467,440,
    416,392,370,349,330,311,294,277,262,247,233,220,
    208,196,185,174,165,155,147,138,131,123,116,110,
    104,98,92,87,82,77,73,69,65,61,58,55,
    52,49,46,43,41,38,36,34,32,30,29,27
  ],
  // Tuning 5
  [
    1652,1558,1472,1388,1310,1238,1168,1102,1040,982,928,874,
    826,779,736,694,655,619,584,551,520,491,464,437,
    413,389,368,347,327,309,292,275,260,245,232,218,
    206,194,184,173,163,154,146,137,130,122,116,109,
    103,97,92,86,81,77,73,68,65,61,58,54,
    51,48,46,43,40,38,36,34,32,30,29,27
  ],
  // Tuning 6
  [
    1640,1548,1460,1378,1302,1228,1160,1094,1032,976,920,868,
    820,774,730,689,651,614,580,547,516,488,460,434,
    410,387,365,344,325,307,290,273,258,244,230,217,
    205,193,182,172,162,153,145,136,129,122,115,108,
    102,96,91,86,81,76,72,68,64,61,57,54,
    51,48,45,43,40,38,36,34,32,30,28,27
  ],
  // Tuning 7
  [
    1628,1536,1450,1368,1292,1220,1152,1086,1026,968,914,862,
    814,768,725,684,646,610,576,543,513,484,457,431,
    407,384,362,342,323,305,288,271,256,242,228,215,
    203,192,181,171,161,152,144,135,128,121,114,107,
    101,96,90,85,80,76,72,67,64,60,57,53,
    50,48,45,42,40,38,36,33,32,30,28,26
  ],
  // Tuning 8 (-8)
  [
    1814,1712,1616,1524,1440,1356,1280,1208,1140,1076,1016,960,
    907,856,808,762,720,678,640,604,570,538,508,480,
    453,428,404,381,360,339,320,302,285,269,254,240,
    226,214,202,190,180,170,160,151,143,135,127,120,
    113,107,101,95,90,85,80,75,71,67,63,60,
    56,53,50,47,45,42,40,37,35,33,31,30
  ],
  // Tuning 9 (-7)
  [
    1800,1700,1604,1514,1428,1348,1272,1200,1132,1068,1008,952,
    900,850,802,757,714,674,636,600,566,534,504,476,
    450,425,401,378,357,337,318,300,283,267,252,238,
    225,212,200,189,178,168,159,150,141,133,126,119,
    112,106,100,94,89,84,79,75,70,66,63,59,
    56,53,50,47,44,42,39,37,35,33,31,29
  ],
  // Tuning 10 (-6)
  [
    1788,1688,1592,1502,1418,1338,1264,1192,1124,1062,1002,946,
    894,844,796,751,709,669,632,596,562,531,501,473,
    447,422,398,375,354,334,316,298,281,265,250,236,
    223,211,199,187,177,167,158,149,140,132,125,118,
    111,105,99,93,88,83,79,74,70,66,62,59,
    55,52,49,46,44,41,39,37,35,33,31,29
  ],
  // Tuning 11 (-5)
  [
    1774,1676,1582,1492,1408,1330,1256,1184,1118,1054,996,940,
    887,838,791,746,704,665,628,592,559,527,498,470,
    443,419,395,373,352,332,314,296,279,263,249,235,
    221,209,197,186,176,166,157,148,139,131,124,117,
    110,104,98,93,88,83,78,74,69,65,62,58,
    55,52,49,46,44,41,39,37,34,32,31,29
  ],
  // Tuning 12 (-4)
  [
    1762,1664,1570,1482,1398,1320,1246,1176,1110,1048,990,934,
    881,832,785,741,699,660,623,588,555,524,495,467,
    440,416,392,370,349,330,311,294,277,262,247,233,
    220,208,196,185,174,165,155,147,138,131,123,116,
    110,104,98,92,87,82,77,73,69,65,61,58,
    55,52,49,46,43,41,38,36,34,32,30,29
  ],
  // Tuning 13 (-3)
  [
    1750,1652,1558,1472,1388,1310,1238,1168,1102,1040,982,928,
    875,826,779,736,694,655,619,584,551,520,491,464,
    437,413,389,368,347,327,309,292,275,260,245,232,
    218,206,194,184,173,163,154,146,137,130,122,116,
    109,103,97,92,86,81,77,73,68,65,61,58,
    54,51,48,46,43,40,38,36,34,32,30,29
  ],
  // Tuning 14 (-2)
  [
    1736,1640,1548,1460,1378,1302,1228,1160,1094,1032,976,920,
    868,820,774,730,689,651,614,580,547,516,488,460,
    434,410,387,365,344,325,307,290,273,258,244,230,
    217,205,193,182,172,162,153,145,136,129,122,115,
    108,102,96,91,86,81,76,72,68,64,61,57,
    54,51,48,45,43,40,38,36,34,32,30,28
  ],
  // Tuning 15 (-1)
  [
    1724,1628,1536,1450,1368,1292,1220,1152,1086,1026,968,914,
    862,814,768,725,684,646,610,576,543,513,484,457,
    431,407,384,362,342,323,305,288,271,256,242,228,
    215,203,192,181,171,161,152,144,135,128,121,114,
    107,101,96,90,85,80,76,72,67,64,60,57,
    53,50,48,45,42,40,38,36,33,32,30,28
  ]
];

export const PERIOD_TABLE = PROTRACKER_PERIOD_TABLES[0];

export const NOTE_NAMES = [
  "C-0", "C#0", "D-0", "D#0", "E-0", "F-0", "F#0", "G-0", "G#0", "A-0", "A#0", "B-0",
  "C-1", "C#1", "D-1", "D#1", "E-1", "F-1", "F#1", "G-1", "G#1", "A-1", "A#1", "B-1",
  "C-2", "C#2", "D-2", "D#2", "E-2", "F-2", "F#2", "G-2", "G#2", "A-2", "A#2", "B-2",
  "C-3", "C#3", "D-3", "D#3", "E-3", "F-3", "F#3", "G-3", "G#3", "A-3", "A#3", "B-3",
  "C-4", "C#4", "D-4", "D#4", "E-4", "F-4", "F#4", "G-4", "G#4", "A-4", "A#4", "B-4",
  "C-5", "C#5", "D-5", "D#5", "E-5", "F-5", "F#5", "G-5", "G#5", "A-5", "A#5", "B-5"
];

// Map period to note index
export function periodToNoteIndex(period) {
  if (!period || period <= 0) return -1;
  let closest = 0;
  let minDiff = 999999;
  for (let i = 0; i < PERIOD_TABLE.length; i++) {
    const diff = Math.abs(PERIOD_TABLE[i] - period);
    if (diff < minDiff) {
      minDiff = diff;
      closest = i;
    }
  }
  return closest;
}

export function periodToNoteName(period) {
  const idx = periodToNoteIndex(period);
  if (idx >= 0 && idx < NOTE_NAMES.length) {
    return NOTE_NAMES[idx];
  }
  return "---";
}

export function noteNameToPeriod(name, finetune = 0) {
  const idx = NOTE_NAMES.indexOf(name);
  const ft = (finetune & 0x0F);
  const table = PROTRACKER_PERIOD_TABLES[ft] || PERIOD_TABLE;
  if (idx >= 0 && idx < table.length) {
    return table[idx];
  }
  return 0;
}

export function getFinetunedPeriod(noteIndex, finetune = 0) {
  const ft = (finetune & 0x0F);
  const table = PROTRACKER_PERIOD_TABLES[ft] || PERIOD_TABLE;
  if (noteIndex >= 0 && noteIndex < table.length) {
    return table[noteIndex];
  }
  return PERIOD_TABLE[Math.max(0, Math.min(PERIOD_TABLE.length - 1, noteIndex))];
}

/**
 * 1-pole / 2-pole RC Low-Pass Filter simulating the Amiga hardware audio filter
 * (Classic "LED Filter", ~4.4 kHz cutoff when active).
 */
export class AmigaLowPassFilter {
  constructor(sampleRate) {
    this.sampleRate = sampleRate;
    this.enabled = true;
    this.y1L = 0;
    this.y2L = 0;
    this.y1R = 0;
    this.y2R = 0;
    this.updateCoefficients();
  }

  setSampleRate(rate) {
    this.sampleRate = rate;
    this.updateCoefficients();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  updateCoefficients() {
    const cutoff = 4400; // Hz
    const rc = 1.0 / (2 * Math.PI * cutoff);
    const dt = 1.0 / this.sampleRate;
    this.alpha = dt / (rc + dt);
  }

  process(sampleL, sampleR) {
    if (!this.enabled) {
      return [sampleL, sampleR];
    }
    this.y1L += this.alpha * (sampleL - this.y1L);
    this.y2L += this.alpha * (this.y1L - this.y2L);

    this.y1R += this.alpha * (sampleR - this.y1R);
    this.y2R += this.alpha * (this.y1R - this.y2R);

    return [this.y2L, this.y2R];
  }

  reset() {
    this.y1L = 0;
    this.y2L = 0;
    this.y1R = 0;
    this.y2R = 0;
  }
}

/**
 * Single Amiga Paula DMA Channel
 */
export class PaulaChannel {
  constructor(channelIndex) {
    this.channelIndex = channelIndex; // 0, 1, 2, 3
    this.panLeft = (channelIndex === 0 || channelIndex === 3) ? 1.0 : 0.0;
    this.panRight = (channelIndex === 1 || channelIndex === 2) ? 1.0 : 0.0;
    this.stereoSeparation = 0.85;

    this.sampleData = null; // Float32Array (-1.0 to +1.0)
    this.sampleLength = 0;
    this.loopStart = 0;
    this.loopLength = 2;
    this.loopEnabled = false;

    this.samplePos = 0;
    this.period = 428; // C-2
    this.volume = 64;  // 0 - 64
    this.active = false;
    this.muted = false;

    this.historySize = 256;
    this.history = new Float32Array(this.historySize);
    this.historyIdx = 0;
    this.vu = 0;
  }

  trigger(sampleData, length, loopStart, loopLength, period, volume, offset = 0) {
    this.sampleData = sampleData;
    this.sampleLength = length;
    this.loopStart = loopStart;
    this.loopLength = loopLength;
    this.loopEnabled = (loopLength > 2);
    this.samplePos = offset;
    if (period > 0) this.period = period;
    if (volume !== undefined) this.volume = Math.max(0, Math.min(64, volume));
    this.active = (sampleData && length > 0);
  }

  setPeriod(period) {
    if (period > 0) this.period = period;
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(64, volume));
  }

  setOffset(offset) {
    if (this.sampleData && offset < this.sampleLength) {
      this.samplePos = offset;
    }
  }

  stop() {
    this.active = false;
    this.samplePos = 0;
  }

  nextSample(sampleRate, amigaClock) {
    if (!this.active || !this.sampleData || this.muted || this.period <= 0) {
      this.vu *= 0.92;
      return [0, 0];
    }

    // EXACT AMIGA PAULA FREQUENCY FORMULA: Clock / Period (e.g. 3546895 / 428 = 8287.13 Hz for C-2)
    const paulaFreq = amigaClock / this.period;
    const step = paulaFreq / sampleRate;

    const intPos = Math.floor(this.samplePos);
    let sampleVal = 0;

    const loopEnd = this.loopEnabled ? Math.min(this.sampleLength, this.loopStart + this.loopLength) : this.sampleLength;

    if (intPos < this.sampleData.length) {
      sampleVal = this.sampleData[intPos];
    }

    // Advance position
    this.samplePos += step;

    // Handle end of sample / loop wrap
    if (this.loopEnabled && this.loopLength > 2) {
      if (this.samplePos >= loopEnd) {
        const excess = this.samplePos - loopEnd;
        this.samplePos = this.loopStart + (excess % this.loopLength);
      }
    } else {
      if (this.samplePos >= this.sampleLength) {
        this.active = false;
        this.samplePos = 0;
      }
    }

    // Apply Amiga hardware channel volume (0 to 64)
    const scaledVal = sampleVal * (this.volume / 64.0);

    // Record to oscilloscope
    this.history[this.historyIdx] = scaledVal;
    this.historyIdx = (this.historyIdx + 1) % this.historySize;
    this.vu = Math.max(this.vu * 0.92, Math.abs(scaledVal));

    const leftGain = this.panLeft * this.stereoSeparation + (1 - this.stereoSeparation) * 0.5;
    const rightGain = this.panRight * this.stereoSeparation + (1 - this.stereoSeparation) * 0.5;

    return [scaledVal * leftGain, scaledVal * rightGain];
  }

  getWaveform() {
    const arr = new Float32Array(this.historySize);
    let readIdx = this.historyIdx;
    for (let i = 0; i < this.historySize; i++) {
      arr[i] = this.history[readIdx];
      readIdx = (readIdx + 1) % this.historySize;
    }
    return arr;
  }
}

/**
 * Paula Sound Chip 4-Channel Mixer
 */
export class PaulaMixer {
  constructor(audioContext = null) {
    this.audioContext = audioContext;
    this.sampleRate = audioContext ? audioContext.sampleRate : 44100;
    this.clock = AMIGA_PAL_CLOCK;
    this.filter = new AmigaLowPassFilter(this.sampleRate);
    this.masterVolume = 1.0;

    this.channels = [
      new PaulaChannel(0), // Channel 1 (Melody) -> Left
      new PaulaChannel(1), // Channel 2 (Accompany) -> Right
      new PaulaChannel(2), // Channel 3 (Bass) -> Right
      new PaulaChannel(3)  // Channel 4 (Percussions) -> Left
    ];
  }

  setSampleRate(rate) {
    this.sampleRate = rate;
    this.filter.setSampleRate(rate);
  }

  setClockPAL() {
    this.clock = AMIGA_PAL_CLOCK;
  }

  setClockNTSC() {
    this.clock = AMIGA_NTSC_CLOCK;
  }

  setFilterLED(enabled) {
    this.filter.setEnabled(enabled);
  }

  setStereoSeparation(sep) {
    for (const ch of this.channels) {
      ch.stereoSeparation = Math.max(0, Math.min(1, sep));
    }
  }

  stopAll() {
    for (const ch of this.channels) {
      ch.stop();
    }
  }

  renderAudioBlock(leftOut, rightOut, numSamples) {
    for (let i = 0; i < numSamples; i++) {
      let mixL = 0;
      let mixR = 0;

      for (let c = 0; c < 4; c++) {
        const [sL, sR] = this.channels[c].nextSample(this.sampleRate, this.clock);
        mixL += sL;
        mixR += sR;
      }

      mixL *= 0.5 * this.masterVolume;
      mixR *= 0.5 * this.masterVolume;

      const [fL, fR] = this.filter.process(mixL, mixR);

      leftOut[i] = Math.max(-1.0, Math.min(1.0, fL));
      rightOut[i] = Math.max(-1.0, Math.min(1.0, fR));
    }
  }
}
