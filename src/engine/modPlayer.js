/**
 * ProTracker & Soundtracker MOD Sequencer & Replayer Engine
 * Powered by Paula 8364 Sound Chip Emulation with authentic 1987 Amiga nuances.
 */

import { PaulaMixer, PROTRACKER_PERIOD_TABLES, PERIOD_TABLE, NOTE_NAMES, periodToNoteIndex, getFinetunedPeriod } from "./paula.js";
import { ModData } from "./modBinary.js";

// Standard ProTracker 32-entry sine table for Vibrato & Tremolo
const SINE_TABLE = [
  0,  24,  49,  74,  97, 120, 141, 161,
 180, 197, 212, 224, 235, 244, 250, 253,
 255, 253, 250, 244, 235, 224, 212, 197,
 180, 161, 141, 120,  97,  74,  49,  24
];

export class ChannelState {
  constructor(index) {
    this.index = index;
    this.sampleIdx = 0;
    this.note = "---";
    this.noteIndex = -1;
    this.period = 0;
    this.basePeriod = 0;
    this.targetPeriod = 0;
    this.volume = 64;
    this.fineTune = 0;

    // Slide & modulation memories
    this.portaSpeed = 0;
    this.vibratoSpeed = 0;
    this.vibratoDepth = 0;
    this.vibratoPos = 0;
    this.tremoloSpeed = 0;
    this.tremoloDepth = 0;
    this.tremoloPos = 0;
    this.sampleOffset = 0;

    // Note delay state
    this.delayedCell = null;
    this.delayTick = -1;
  }

  reset() {
    this.sampleIdx = 0;
    this.note = "---";
    this.noteIndex = -1;
    this.period = 0;
    this.basePeriod = 0;
    this.targetPeriod = 0;
    this.volume = 64;
    this.fineTune = 0;

    this.portaSpeed = 0;
    this.vibratoSpeed = 0;
    this.vibratoDepth = 0;
    this.vibratoPos = 0;
    this.tremoloSpeed = 0;
    this.tremoloDepth = 0;
    this.tremoloPos = 0;
    this.sampleOffset = 0;
    this.delayedCell = null;
    this.delayTick = -1;
  }
}

export class ModPlayer {
  constructor() {
    this.audioContext = null;
    this.node = null;
    this.mixer = new PaulaMixer();

    this.mod = new ModData();

    this.isPlaying = false;
    this.playMode = "song"; // "song" or "pattern"

    this.songPos = 0;
    this.row = 0;
    this.tick = 0;

    this.speed = 6;       // Ticks per row (Default 6)
    this.bpm = 125;       // BPM (Default 125 = 50Hz VBL)
    this.samplesPerTick = 0;
    this.tickSampleCounter = 0;

    this.jumpPosition = -1;
    this.breakRow = -1;
    this.patternDelay = 0;

    this.channelStates = [
      new ChannelState(0),
      new ChannelState(1),
      new ChannelState(2),
      new ChannelState(3)
    ];

    // UI Callbacks
    this.onRowChange = null;
    this.onTickUpdate = null;
    this.onSongEnd = null;
  }

  initAudio() {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioCtx();
      this.mixer.setSampleRate(this.audioContext.sampleRate);
      this.updateTiming();

      const bufferSize = 2048;
      this.node = this.audioContext.createScriptProcessor(bufferSize, 0, 2);
      this.node.onaudioprocess = (e) => this.processAudio(e);
      this.node.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
  }

  loadMod(modData) {
    this.stop();
    this.mod = modData;
    this.songPos = 0;
    this.row = 0;
    this.tick = 0;
    this.speed = modData.speed || 6;
    this.bpm = modData.bpm || 125;
    this.jumpPosition = -1;
    this.breakRow = -1;
    this.patternDelay = 0;

    for (let i = 0; i < 4; i++) {
      this.channelStates[i].reset();
    }
    this.mixer.stopAll();
    this.updateTiming();
  }

  updateTiming() {
    if (!this.audioContext) return;
    // Amiga 50Hz VBL standard: Tick rate = (BPM * 2) / 5 Hz (e.g. 125 * 2 / 5 = 50 Hz)
    const tickRateHz = (this.bpm * 2) / 5.0;
    this.samplesPerTick = Math.max(10, Math.floor(this.audioContext.sampleRate / tickRateHz));
  }

  setBPM(bpm) {
    this.bpm = Math.max(32, Math.min(255, bpm));
    this.updateTiming();
  }

  setSpeed(speed) {
    this.speed = Math.max(1, Math.min(32, speed));
  }

  playSong(startPos = 0, startRow = 0) {
    this.initAudio();
    this.playMode = "song";
    this.songPos = Math.min(this.mod.songLength - 1, Math.max(0, startPos));
    this.row = Math.min(63, Math.max(0, startRow));
    this.tick = 0;
    this.tickSampleCounter = 0;
    this.jumpPosition = -1;
    this.breakRow = -1;
    this.patternDelay = 0;
    this.isPlaying = true;

    this.processTick();
  }

  playPattern(patternIdx = 0, startRow = 0) {
    this.initAudio();
    this.playMode = "pattern";
    this.songPos = 0;
    this.row = Math.min(63, Math.max(0, startRow));
    this.tick = 0;
    this.tickSampleCounter = 0;
    this.isPlaying = true;

    this.processTick();
  }

  stop() {
    this.isPlaying = false;
    this.tick = 0;
    this.mixer.stopAll();
    for (let i = 0; i < 4; i++) {
      this.channelStates[i].period = 0;
    }
  }

  getCurrentPatternIndex() {
    return this.mod.order[this.songPos] || 0;
  }

  getCurrentPattern() {
    const pIdx = this.getCurrentPatternIndex();
    return this.mod.patterns[pIdx] || this.mod.patterns[0];
  }

  previewNote(sampleIdx, noteNameOrPeriod, volume = 64, channelIdx = 0) {
    this.initAudio();
    if (sampleIdx < 1 || sampleIdx > this.mod.samples.length) return;
    const s = this.mod.samples[sampleIdx - 1];
    if (!s || s.length === 0 || !s.data) return;

    let period = 428;
    if (typeof noteNameOrPeriod === "string") {
      const idx = NOTE_NAMES.indexOf(noteNameOrPeriod);
      period = idx >= 0 ? (s.finetune !== 0 ? getFinetunedPeriod(idx, s.finetune) : PERIOD_TABLE[idx]) : 428;
    } else {
      period = noteNameOrPeriod || 428;
    }

    const ch = this.mixer.channels[channelIdx % 4];
    ch.trigger(s.data, s.length, s.repeatOffset, s.repeatLength, period, volume, 0);
  }

  /**
   * Main Tracker Tick Engine
   */
  processTick() {
    if (!this.isPlaying) return;

    const pattern = this.getCurrentPattern();
    if (!pattern) return;

    const rowData = pattern[this.row] || [];

    if (this.tick === 0) {
      // Row Step
      for (let c = 0; c < 4; c++) {
        const cell = rowData[c] || { note: "---", period: 0, sample: 0, effect: 0, param: 0 };
        const ch = this.mixer.channels[c];
        const state = this.channelStates[c];

        // Check if there is an EDx (Note Delay) effect
        if (cell.effect === 0x0E && ((cell.param >> 4) & 0x0F) === 0x0D) {
          state.delayedCell = cell;
          state.delayTick = cell.param & 0x0F;
          continue;
        }

        this.triggerCell(c, cell);
      }

      if (this.onRowChange) {
        this.onRowChange(this.row, this.songPos, this.getCurrentPatternIndex());
      }
    } else {
      // Ticks 1 to (speed - 1)
      for (let c = 0; c < 4; c++) {
        const cell = rowData[c] || { note: "---", period: 0, sample: 0, effect: 0, param: 0 };
        const state = this.channelStates[c];

        // Delayed note check (EDx)
        if (state.delayTick === this.tick && state.delayedCell) {
          this.triggerCell(c, state.delayedCell);
          state.delayedCell = null;
          state.delayTick = -1;
        }

        this.processEffectTickN(c, cell.effect, cell.param);
      }
    }

    if (this.onTickUpdate) {
      this.onTickUpdate(this.tick, this.speed);
    }

    // Advance Tick / Row / Position
    this.tick++;
    if (this.tick >= this.speed) {
      this.tick = 0;

      // Handle Pattern Delay (EEx)
      if (this.patternDelay > 0) {
        this.patternDelay--;
        return;
      }

      // Handle Position Jump (Bxx) or Pattern Break (Dxx)
      if (this.jumpPosition >= 0 || this.breakRow >= 0) {
        if (this.jumpPosition >= 0) {
          this.songPos = this.jumpPosition;
          this.jumpPosition = -1;
        } else {
          this.songPos++;
        }
        this.row = this.breakRow >= 0 ? this.breakRow : 0;
        this.breakRow = -1;

        if (this.songPos >= this.mod.songLength) {
          this.songPos = this.mod.restartPos || 0;
          if (this.onSongEnd) this.onSongEnd();
        }
      } else {
        this.row++;
        if (this.row >= 64) {
          this.row = 0;
          if (this.playMode === "song") {
            this.songPos++;
            if (this.songPos >= this.mod.songLength) {
              this.songPos = this.mod.restartPos || 0;
              if (this.onSongEnd) this.onSongEnd();
            }
          }
        }
      }
    }
  }

  triggerCell(c, cell) {
    const ch = this.mixer.channels[c];
    const state = this.channelStates[c];

    // Sample selection
    if (cell.sample > 0 && cell.sample <= this.mod.samples.length) {
      state.sampleIdx = cell.sample;
      const s = this.mod.samples[cell.sample - 1];
      if (s) {
        state.volume = s.volume;
        state.fineTune = s.finetune;
        ch.setVolume(state.volume);
      }
    }

    // Note trigger
    if (cell.period > 0) {
      const noteIdx = periodToNoteIndex(cell.period);
      state.noteIndex = noteIdx;
      const effectivePeriod = state.fineTune !== 0 ? getFinetunedPeriod(noteIdx, state.fineTune) : cell.period;

      state.basePeriod = effectivePeriod;
      state.targetPeriod = effectivePeriod;

      // If not Tone Portamento (3xx or 5xx), retrigger
      if (cell.effect !== 0x03 && cell.effect !== 0x05) {
        state.period = effectivePeriod;
        state.vibratoPos = 0;
        state.tremoloPos = 0;

        if (state.sampleIdx > 0) {
          const s = this.mod.samples[state.sampleIdx - 1];
          if (s && s.length > 0 && s.data) {
            let startOffset = 0;
            if (cell.effect === 0x09) {
              if (cell.param > 0) state.sampleOffset = cell.param * 256;
              startOffset = state.sampleOffset;
            }
            ch.trigger(s.data, s.length, s.repeatOffset, s.repeatLength, state.period, state.volume, startOffset);
          }
        }
      }
    }

    // Process Tick 0 Effects
    this.processEffectTick0(c, cell.effect, cell.param);
  }

  processEffectTick0(c, effect, param) {
    const ch = this.mixer.channels[c];
    const state = this.channelStates[c];
    const x = (param >> 4) & 0x0F;
    const y = param & 0x0F;

    switch (effect) {
      case 0x00: // Arpeggio on tick 0 (reset to base note pitch)
        if (state.period > 0) ch.setPeriod(state.period);
        break;

      case 0x03: // Tone Portamento
        if (param > 0) state.portaSpeed = param;
        break;

      case 0x04: // Vibrato
        if (x > 0) state.vibratoSpeed = x;
        if (y > 0) state.vibratoDepth = y;
        break;

      case 0x09: // Set Sample Offset
        if (param > 0) state.sampleOffset = param * 256;
        break;

      case 0x0B: // Position Jump
        this.jumpPosition = param;
        this.breakRow = 0;
        break;

      case 0x0C: // Set Volume
        state.volume = Math.min(64, param);
        ch.setVolume(state.volume);
        break;

      case 0x0D: // Pattern Break
        this.breakRow = x * 10 + y;
        if (this.breakRow > 63) this.breakRow = 0;
        break;

      case 0x0E: // Extended Commands
        switch (x) {
          case 0x0: // Set Filter (0 = On, 1 = Off)
            this.mixer.setFilterLED(y === 0);
            break;
          case 0x1: // Fine Portamento Up
            state.period = Math.max(113, state.period - y);
            ch.setPeriod(state.period);
            break;
          case 0x2: // Fine Portamento Down
            state.period = Math.min(856, state.period + y);
            ch.setPeriod(state.period);
            break;
          case 0xA: // Fine Volume Slide Up
            state.volume = Math.min(64, state.volume + y);
            ch.setVolume(state.volume);
            break;
          case 0xB: // Fine Volume Slide Down
            state.volume = Math.max(0, state.volume - y);
            ch.setVolume(state.volume);
            break;
          case 0xE: // Pattern Delay
            this.patternDelay = y;
            break;
        }
        break;

      case 0x0F: // Set Speed / BPM
        if (param <= 32 && param > 0) {
          this.setSpeed(param);
        } else if (param > 32) {
          this.setBPM(param);
        }
        break;
    }
  }

  processEffectTickN(c, effect, param) {
    const ch = this.mixer.channels[c];
    const state = this.channelStates[c];
    const x = (param >> 4) & 0x0F;
    const y = param & 0x0F;

    switch (effect) {
      case 0x00: // Arpeggio (0xy)
        if (param > 0 && state.period > 0) {
          const baseNote = state.noteIndex >= 0 ? state.noteIndex : periodToNoteIndex(state.period);
          let offset = 0;
          if (this.tick % 3 === 1) offset = x;
          else if (this.tick % 3 === 2) offset = y;

          const targetNote = baseNote + offset;
          const targetPeriod = state.fineTune !== 0 ? getFinetunedPeriod(targetNote, state.fineTune) : PERIOD_TABLE[Math.min(PERIOD_TABLE.length - 1, targetNote)];
          ch.setPeriod(targetPeriod);
        }
        break;

      case 0x01: // Portamento Up (1xx)
        state.period = Math.max(113, state.period - param);
        ch.setPeriod(state.period);
        break;

      case 0x02: // Portamento Down (2xx)
        state.period = Math.min(856, state.period + param);
        ch.setPeriod(state.period);
        break;

      case 0x03: // Tone Portamento (3xx)
      case 0x05: // Tone Portamento + Volume Slide (5xy)
        if (state.period !== state.targetPeriod && state.targetPeriod > 0) {
          if (state.period < state.targetPeriod) {
            state.period = Math.min(state.targetPeriod, state.period + state.portaSpeed);
          } else {
            state.period = Math.max(state.targetPeriod, state.period - state.portaSpeed);
          }
          ch.setPeriod(state.period);
        }
        if (effect === 0x05) {
          this.applyVolumeSlide(state, ch, x, y);
        }
        break;

      case 0x04: // Vibrato (4xy)
      case 0x06: // Vibrato + Volume Slide (6xy)
        const sineVal = SINE_TABLE[state.vibratoPos & 31];
        const vibDelta = Math.floor((sineVal * state.vibratoDepth) / 128);
        const vibPeriod = (state.vibratoPos & 32) ? state.period - vibDelta : state.period + vibDelta;
        ch.setPeriod(Math.max(113, Math.min(856, vibPeriod)));
        state.vibratoPos = (state.vibratoPos + state.vibratoSpeed) & 63;

        if (effect === 0x06) {
          this.applyVolumeSlide(state, ch, x, y);
        }
        break;

      case 0x07: // Tremolo (7xy)
        const tremSine = SINE_TABLE[state.tremoloPos & 31];
        const tremDelta = Math.floor((tremSine * state.tremoloDepth) / 64);
        const tremVol = (state.tremoloPos & 32) ? state.volume - tremDelta : state.volume + tremDelta;
        ch.setVolume(Math.max(0, Math.min(64, tremVol)));
        state.tremoloPos = (state.tremoloPos + state.tremoloSpeed) & 63;
        break;

      case 0x0A: // Volume Slide (Axy)
        this.applyVolumeSlide(state, ch, x, y);
        break;

      case 0x0E: // Extended Commands Tick N
        if (x === 0x9) { // Retrigger Note (E9y)
          if (y > 0 && this.tick % y === 0) {
            if (state.sampleIdx > 0) {
              const s = this.mod.samples[state.sampleIdx - 1];
              if (s && s.length > 0) ch.trigger(s.data, s.length, s.repeatOffset, s.repeatLength, state.period, state.volume, 0);
            }
          }
        } else if (x === 0xC) { // Note Cut (ECy)
          if (this.tick === y) {
            state.volume = 0;
            ch.setVolume(0);
          }
        }
        break;
    }
  }

  applyVolumeSlide(state, ch, x, y) {
    if (x > 0) {
      state.volume = Math.min(64, state.volume + x);
    } else if (y > 0) {
      state.volume = Math.max(0, state.volume - y);
    }
    ch.setVolume(state.volume);
  }

  processAudio(e) {
    const leftOut = e.outputBuffer.getChannelData(0);
    const rightOut = e.outputBuffer.getChannelData(1);
    const numSamples = leftOut.length;

    let sampleIdx = 0;
    while (sampleIdx < numSamples) {
      if (this.isPlaying) {
        if (this.tickSampleCounter <= 0) {
          this.processTick();
          this.tickSampleCounter = this.samplesPerTick;
        }
        const blockLen = Math.min(numSamples - sampleIdx, this.tickSampleCounter);
        const subLeft = leftOut.subarray(sampleIdx, sampleIdx + blockLen);
        const subRight = rightOut.subarray(sampleIdx, sampleIdx + blockLen);

        this.mixer.renderAudioBlock(subLeft, subRight, blockLen);
        this.tickSampleCounter -= blockLen;
        sampleIdx += blockLen;
      } else {
        const blockLen = numSamples - sampleIdx;
        const subLeft = leftOut.subarray(sampleIdx, sampleIdx + blockLen);
        const subRight = rightOut.subarray(sampleIdx, sampleIdx + blockLen);
        this.mixer.renderAudioBlock(subLeft, subRight, blockLen);
        sampleIdx += blockLen;
      }
    }
  }
}
