/**
 * Binary MOD (Soundtracker & Protracker) Parser & Exporter
 * Handles 15-sample Soundtracker 1.0/1.21 modules and 31-sample standard Protracker modules.
 */

import { PERIOD_TABLE, NOTE_NAMES, periodToNoteName } from "./paula.js";

export class ModData {
  constructor() {
    this.name = "UNTITLED SONG";
    this.is15Sample = false;
    this.numSamples = 15; // 15 for original Soundtracker, 31 for Protracker
    this.tag = "M.K.";
    
    // Sample headers array (index 0 to 14 or 30)
    this.samples = [];
    for (let i = 0; i < 31; i++) {
      this.samples.push({
        index: i + 1,
        name: "",
        length: 0,        // in bytes
        finetune: 0,      // 0 to 15 (-8 to +7)
        volume: 64,       // 0 to 64
        repeatOffset: 0,  // in bytes
        repeatLength: 2,  // in bytes
        data: new Float32Array(0) // normalized -1.0 to 1.0
      });
    }

    this.songLength = 1;
    this.restartPos = 0;
    this.order = new Uint8Array(128); // Pattern numbers for each song position
    
    // Array of Pattern objects
    // Each pattern has 64 rows, each row has 4 channels
    // Cell = { note: "C-2", period: 428, sample: 1, effect: 0, param: 0 }
    this.patterns = [];
    this.patterns.push(this.createEmptyPattern());

    this.speed = 6;     // Ticks per row (Default 6)
    this.bpm = 125;     // Beats per minute (Default 125 = 50Hz VBL)
  }

  createEmptyPattern() {
    const pat = [];
    for (let r = 0; r < 64; r++) {
      const row = [];
      for (let c = 0; c < 4; c++) {
        row.push({
          note: "---",
          period: 0,
          sample: 0,
          effect: 0,
          param: 0
        });
      }
      pat.push(row);
    }
    return pat;
  }
}

export class ModBinary {
  /**
   * Parses an ArrayBuffer containing a .MOD file
   * @param {ArrayBuffer} buffer 
   * @returns {ModData}
   */
  static parse(buffer) {
    const data = new DataView(buffer);
    const mod = new ModData();
    const len = buffer.byteLength;

    // Detect format: Check signature at offset 1080 (for 31-sample mods)
    let tag = "";
    if (len >= 1084) {
      tag = String.fromCharCode(
        data.getUint8(1080),
        data.getUint8(1081),
        data.getUint8(1082),
        data.getUint8(1083)
      );
    }

    const is31Sample = (
      tag === "M.K." ||
      tag === "M!K!" ||
      tag === "FLT4" ||
      tag === "4CHN" ||
      tag === "2CHN" ||
      tag === "CD81" ||
      tag === "OKTA" ||
      tag === "OCTA"
    );

    mod.is15Sample = !is31Sample;
    mod.numSamples = is31Sample ? 31 : 15;
    mod.tag = is31Sample ? tag : "ST15";

    // Read Song Name (20 bytes at offset 0)
    let songName = "";
    for (let i = 0; i < 20; i++) {
      const ch = data.getUint8(i);
      if (ch !== 0) songName += String.fromCharCode(ch);
    }
    mod.name = songName.trim() || "UNTITLED";

    let offset = 20;
    let totalSampleBytes = 0;

    // Read Sample Headers (15 or 31 samples, 30 bytes each)
    for (let i = 0; i < mod.numSamples; i++) {
      let sampleName = "";
      for (let j = 0; j < 22; j++) {
        const ch = data.getUint8(offset + j);
        if (ch !== 0) sampleName += String.fromCharCode(ch);
      }

      const sampleLenWords = data.getUint16(offset + 22);
      const sampleLenBytes = sampleLenWords * 2;
      const finetuneNibble = data.getUint8(offset + 24) & 0x0F;
      const volume = data.getUint8(offset + 25);
      const repOffsetWords = data.getUint16(offset + 26);
      const repLenWords = data.getUint16(offset + 28);

      mod.samples[i].name = sampleName.trim();
      mod.samples[i].length = sampleLenBytes;
      mod.samples[i].finetune = finetuneNibble;
      mod.samples[i].volume = Math.min(64, volume);
      mod.samples[i].repeatOffset = repOffsetWords * 2;
      mod.samples[i].repeatLength = repLenWords * 2;

      totalSampleBytes += sampleLenBytes;
      offset += 30;
    }

    // Read Song Length and Order Table
    mod.songLength = data.getUint8(offset);
    mod.restartPos = data.getUint8(offset + 1);
    offset += 2;

    let maxPatternInOrder = 0;
    let maxPatternInAll = 0;

    for (let i = 0; i < 128; i++) {
      const patIdx = data.getUint8(offset + i);
      mod.order[i] = patIdx;
      if (i < mod.songLength && patIdx > maxPatternInOrder) {
        maxPatternInOrder = patIdx;
      }
      if (patIdx > maxPatternInAll) {
        maxPatternInAll = patIdx;
      }
    }
    offset += 128;

    // If 31-sample mod, skip 4-byte signature
    if (is31Sample) {
      offset += 4;
    }

    // Calculate exact number of patterns stored in file
    const patStartOffset = offset;
    let numPatterns = 0;

    if (is31Sample) {
      numPatterns = maxPatternInOrder + 1;
      // If file length permits more patterns, verify pattern count
      const availableBytes = len - patStartOffset - totalSampleBytes;
      if (availableBytes >= (maxPatternInAll + 1) * 1024) {
        numPatterns = Math.max(numPatterns, maxPatternInAll + 1);
      }
    } else {
      // For 15-sample Soundtracker modules:
      // Pattern data is stored between offset 600 and the start of sample PCM data.
      const availableBytes = len - patStartOffset - totalSampleBytes;
      if (availableBytes >= 1024) {
        numPatterns = Math.floor(availableBytes / 1024);
      } else {
        numPatterns = maxPatternInOrder + 1;
      }
    }

    numPatterns = Math.max(1, numPatterns);
    mod.patterns = [];

    for (let p = 0; p < numPatterns; p++) {
      const pattern = [];
      for (let r = 0; r < 64; r++) {
        const row = [];
        for (let c = 0; c < 4; c++) {
          if (offset + 4 <= len) {
            const b0 = data.getUint8(offset);
            const b1 = data.getUint8(offset + 1);
            const b2 = data.getUint8(offset + 2);
            const b3 = data.getUint8(offset + 3);
            offset += 4;

            // Extract Sample Index (upper 4 bits of b0 and upper 4 bits of b2)
            const sampleIdx = (b0 & 0xF0) | ((b2 & 0xF0) >> 4);

            // Extract Period (lower 4 bits of b0 and all of b1)
            const period = ((b0 & 0x0F) << 8) | b1;

            // Extract Effect (lower 4 bits of b2) and Param (b3)
            const effect = b2 & 0x0F;
            const param = b3;

            const noteName = period > 0 ? periodToNoteName(period) : "---";

            row.push({
              note: noteName,
              period: period,
              sample: sampleIdx,
              effect: effect,
              param: param
            });
          } else {
            row.push({ note: "---", period: 0, sample: 0, effect: 0, param: 0 });
          }
        }
        pattern.push(row);
      }
      mod.patterns.push(pattern);
    }

    // Read Sample PCM Data (8-bit signed)
    for (let i = 0; i < mod.numSamples; i++) {
      const sLen = mod.samples[i].length;
      if (sLen > 0 && offset < len) {
        const readLen = Math.min(sLen, len - offset);
        const floatArr = new Float32Array(sLen);
        for (let s = 0; s < readLen; s++) {
          const rawInt8 = data.getInt8(offset + s);
          floatArr[s] = rawInt8 / 128.0;
        }
        mod.samples[i].data = floatArr;
        offset += readLen;
      } else {
        mod.samples[i].data = new Float32Array(0);
      }
    }

    return mod;
  }

  /**
   * Encodes a ModData object into a standard binary .MOD (Uint8Array)
   * @param {ModData} mod 
   * @returns {Uint8Array}
   */
  static exportToBuffer(mod) {
    const is31 = mod.numSamples === 31 || !mod.is15Sample;
    const numSamples = is31 ? 31 : 15;
    const numPatterns = mod.patterns.length;

    let totalSampleBytes = 0;
    for (let i = 0; i < numSamples; i++) {
      totalSampleBytes += mod.samples[i].length;
    }

    const headerSize = 20 + (numSamples * 30) + 1 + 1 + 128 + (is31 ? 4 : 0);
    const patternSize = numPatterns * 1024;
    const totalSize = headerSize + patternSize + totalSampleBytes;

    const buffer = new ArrayBuffer(totalSize);
    const data = new DataView(buffer);
    let offset = 0;

    // Write Song Name (20 bytes)
    for (let i = 0; i < 20; i++) {
      const code = i < mod.name.length ? mod.name.charCodeAt(i) : 0;
      data.setUint8(offset + i, code);
    }
    offset += 20;

    // Write Sample Headers
    for (let i = 0; i < numSamples; i++) {
      const s = mod.samples[i];
      // Name (22 bytes)
      for (let j = 0; j < 22; j++) {
        const code = j < s.name.length ? s.name.charCodeAt(j) : 0;
        data.setUint8(offset + j, code);
      }
      // Length (words)
      data.setUint16(offset + 22, Math.floor(s.length / 2));
      // Finetune (0-15)
      data.setUint8(offset + 24, (s.finetune || 0) & 0x0F);
      // Volume (0-64)
      data.setUint8(offset + 25, Math.min(64, s.volume));
      // Repeat Offset (words)
      data.setUint16(offset + 26, Math.floor(s.repeatOffset / 2));
      // Repeat Length (words)
      data.setUint16(offset + 28, Math.max(1, Math.floor(s.repeatLength / 2)));

      offset += 30;
    }

    // Song Length & Restart Pos
    data.setUint8(offset, mod.songLength);
    data.setUint8(offset + 1, mod.restartPos || 127);
    offset += 2;

    // Order Table (128 bytes)
    for (let i = 0; i < 128; i++) {
      data.setUint8(offset + i, mod.order[i] || 0);
    }
    offset += 128;

    // Tag (4 bytes for 31-sample)
    if (is31) {
      const tag = mod.tag || "M.K.";
      for (let i = 0; i < 4; i++) {
        data.setUint8(offset + i, tag.charCodeAt(i));
      }
      offset += 4;
    }

    // Write Patterns
    for (let p = 0; p < numPatterns; p++) {
      const pat = mod.patterns[p];
      for (let r = 0; r < 64; r++) {
        for (let c = 0; c < 4; c++) {
          const cell = pat[r][c];
          const sample = cell.sample || 0;
          const period = cell.period || 0;
          const effect = cell.effect || 0;
          const param = cell.param || 0;

          const b0 = ((sample & 0x10)) | ((period >> 8) & 0x0F);
          const b1 = period & 0xFF;
          const b2 = ((sample & 0x0F) << 4) | (effect & 0x0F);
          const b3 = param & 0xFF;

          data.setUint8(offset, b0);
          data.setUint8(offset + 1, b1);
          data.setUint8(offset + 2, b2);
          data.setUint8(offset + 3, b3);
          offset += 4;
        }
      }
    }

    // Write Sample PCM Data
    for (let i = 0; i < numSamples; i++) {
      const s = mod.samples[i];
      if (s.length > 0 && s.data) {
        for (let p = 0; p < s.length; p++) {
          const fval = s.data[p] || 0;
          const ival = Math.max(-128, Math.min(127, Math.round(fval * 128)));
          data.setInt8(offset + p, ival);
        }
        offset += s.length;
      }
    }

    return new Uint8Array(buffer);
  }

  /**
   * Generates a 16-bit Stereo PCM WAV File Blob from Audio Buffers
   */
  static exportToWav(leftChannel, rightChannel, sampleRate = 44100) {
    const numSamples = leftChannel.length;
    const wavBuffer = new ArrayBuffer(44 + numSamples * 4);
    const view = new DataView(wavBuffer);

    // RIFF chunk
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + numSamples * 4, true);
    view.setUint32(8, 0x57415645, false); // "WAVE"

    // FMT chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);  // PCM
    view.setUint16(22, 2, true);  // 2 channels (Stereo)
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 4, true);
    view.setUint16(32, 4, true);
    view.setUint16(34, 16, true); // 16-bit

    // DATA chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, numSamples * 4, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const sampleL = Math.max(-1, Math.min(1, leftChannel[i]));
      const sampleR = Math.max(-1, Math.min(1, rightChannel[i]));
      view.setInt16(offset, sampleL < 0 ? sampleL * 0x8000 : sampleL * 0x7FFF, true);
      view.setInt16(offset + 2, sampleR < 0 ? sampleR * 0x8000 : sampleR * 0x7FFF, true);
      offset += 4;
    }

    return new Blob([wavBuffer], { type: "audio/wav" });
  }
}
