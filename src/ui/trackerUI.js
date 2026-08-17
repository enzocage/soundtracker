/**
 * The Ultimate Soundtracker v1.21 UI Controller
 * Recreates the authentic Commodore Amiga experience by Karsten Obarski.
 */

import { ModPlayer } from "../engine/modPlayer.js";
import { ModBinary, ModData } from "../engine/modBinary.js";
import { NOTE_NAMES, PERIOD_TABLE, noteNameToPeriod, periodToNoteName } from "../engine/paula.js";

// PC Keyboard to Amiga Note Mapping (Octaves 1, 2, 3)
const KEYBOARD_NOTE_MAP = {
  // Octave 1
  "KeyZ": "C-1", "KeyS": "C#1", "KeyX": "D-1", "KeyD": "D#1",
  "KeyC": "E-1", "KeyV": "F-1", "KeyG": "F#1", "KeyB": "G-1",
  "KeyH": "G#1", "KeyN": "A-1", "KeyJ": "A#1", "KeyM": "B-1",
  // Octave 2
  "KeyQ": "C-2", "Digit2": "C#2", "KeyW": "D-2", "Digit3": "D#2",
  "KeyE": "E-2", "KeyR": "F-2", "Digit5": "F#2", "KeyT": "G-2",
  "Digit6": "G#2", "KeyY": "A-2", "Digit7": "A#2", "KeyU": "B-2",
  // Octave 3
  "KeyI": "C-3", "Digit9": "C#3", "KeyO": "D-3", "Digit0": "D#3",
  "KeyP": "E-3"
};

export class TrackerUI {
  constructor() {
    this.player = new ModPlayer();
    
    // UI State
    this.cursorRow = 0;
    this.cursorChannel = 0;
    this.cursorCol = 0; // 0 = Note, 1 = SampleHi, 2 = SampleLo, 3 = Effect, 4 = ParamHi, 5 = ParamLo
    this.currentPreset = 1; // 1 to 15 (or 31)
    this.editMode = false;
    this.octaveShift = 0;
    
    // Loaded song/sample databases
    this.songsManifest = [];
    this.samplesManifest = [];
    this.currentDisk = "ST-01";
    this.loadedModName = "amegas.mod";

    // Visual Oscilloscope Canvas contexts
    this.scopeCanvases = [];
    this.scopeCtxs = [];

    // Waveform editor state
    this.waveCanvas = null;
    this.waveCtx = null;
    this.isDrawingWave = false;

    this.initDOM();
    this.initEvents();
    this.initPianoKeyboard();
    this.initOscilloscopes();
    this.loadManifests();
  }

  initDOM() {
    // Top Parameters
    this.valPos = document.getElementById("val-position");
    this.valPat = document.getElementById("val-pattern");
    this.valSongLen = document.getElementById("val-songlen");
    this.valPreset = document.getElementById("val-preset");
    this.valSound = document.getElementById("val-sound");
    this.valSampleLen = document.getElementById("val-sample-len");
    this.valVolume = document.getElementById("val-volume");
    this.valRepeat = document.getElementById("val-repeat");
    this.valReplen = document.getElementById("val-replen");

    // Master Buttons
    this.btnPlayPattern = document.getElementById("btn-play-pattern");
    this.btnPlaySong = document.getElementById("btn-play-song");
    this.btnStop = document.getElementById("btn-stop");
    this.btnEdit = document.getElementById("btn-edit");

    // Action Buttons
    this.btnUsePreset = document.getElementById("btn-use-preset");
    this.btnSaveSong = document.getElementById("btn-save-song");
    this.btnLoadSong = document.getElementById("btn-load-song");
    this.btnLoadSample = document.getElementById("btn-load-sample");

    // Song/Sample Inputs
    this.songNameInput = document.getElementById("song-name-input");
    this.sampleNameInput = document.getElementById("sample-name-input");

    // Step display
    this.stepDisplay = document.getElementById("current-step-display");

    // Pattern Viewport
    this.patternMatrix = document.getElementById("pattern-matrix");

    // Status elements
    this.clockModeLabel = document.getElementById("clock-mode-label");
    this.filterLed = document.getElementById("filter-led");
    this.statusBpm = document.getElementById("status-bpm");
    this.statusSpeed = document.getElementById("status-speed");
    this.statusOctave = document.getElementById("status-octave");
    this.modFormatBadge = document.getElementById("mod-format-badge");

    // Modals
    this.modalJukebox = document.getElementById("modal-jukebox");
    this.modalSampleBrowser = document.getElementById("modal-sample-browser");
    this.modalWaveEditor = document.getElementById("modal-wave-editor");
    this.modalDiskOps = document.getElementById("modal-disk-ops");
    this.modalHelp = document.getElementById("modal-help");

    // Oscilloscope canvases
    for (let i = 0; i < 4; i++) {
      const c = document.getElementById(`scope-ch${i}`);
      this.scopeCanvases.push(c);
      this.scopeCtxs.push(c.getContext("2d"));
    }

    // Waveform Editor canvas
    this.waveCanvas = document.getElementById("wave-editor-canvas");
    if (this.waveCanvas) {
      this.waveCtx = this.waveCanvas.getContext("2d");
    }
  }

  async loadManifests() {
    try {
      const respSongs = await fetch("assets/songs.json");
      this.songsManifest = await respSongs.json();
      this.populateJukebox();
    } catch (e) {
      console.warn("Could not load songs.json:", e);
    }

    try {
      const respSamples = await fetch("assets/samples.json");
      this.samplesManifest = await respSamples.json();
      this.renderSampleDiskTable();
    } catch (e) {
      console.warn("Could not load samples.json:", e);
    }

    // Load default starter song (Amegas by Karsten Obarski)
    this.loadSongByFilename("amegas.mod");
  }

  initEvents() {
    // Master Transport Buttons
    this.btnPlaySong.addEventListener("click", () => this.togglePlaySong());
    this.btnPlayPattern.addEventListener("click", () => this.togglePlayPattern());
    this.btnStop.addEventListener("click", () => this.stopPlayback());
    this.btnEdit.addEventListener("click", () => this.toggleEditMode());

    // Parameter Buttons (+/-)
    this.bindIncDec("btn-pos-inc", "btn-pos-dec", () => this.changePosition(1), () => this.changePosition(-1));
    this.bindIncDec("btn-pat-inc", "btn-pat-dec", () => this.changePattern(1), () => this.changePattern(-1));
    this.bindIncDec("btn-len-inc", "btn-len-dec", () => this.changeSongLength(1), () => this.changeSongLength(-1));
    this.bindIncDec("btn-preset-inc", "btn-preset-dec", () => this.changePreset(1), () => this.changePreset(-1));
    this.bindIncDec("btn-sound-inc", "btn-sound-dec", () => this.changePreset(1), () => this.changePreset(-1));
    this.bindIncDec("btn-slen-inc", "btn-slen-dec", () => this.changeSampleLen(2), () => this.changeSampleLen(-2));
    this.bindIncDec("btn-vol-inc", "btn-vol-dec", () => this.changeVolume(1), () => this.changeVolume(-1));
    this.bindIncDec("btn-rep-inc", "btn-rep-dec", () => this.changeRepeat(2), () => this.changeRepeat(-2));
    this.bindIncDec("btn-replen-inc", "btn-replen-dec", () => this.changeReplen(2), () => this.changeReplen(-2));

    // Action Buttons
    this.btnUsePreset.addEventListener("click", () => {
      this.openModal(this.modalSampleBrowser);
    });
    this.btnSaveSong.addEventListener("click", () => {
      this.openModal(this.modalDiskOps);
    });
    this.btnLoadSong.addEventListener("click", () => {
      this.openModal(this.modalDiskOps);
    });
    this.btnLoadSample.addEventListener("click", () => {
      document.getElementById("file-sample-input").click();
    });

    // Tool Buttons
    document.getElementById("btn-open-jukebox").addEventListener("click", () => this.openModal(this.modalJukebox));
    document.getElementById("btn-open-sample-browser").addEventListener("click", () => this.openModal(this.modalSampleBrowser));
    document.getElementById("btn-open-wave-editor").addEventListener("click", () => {
      this.openModal(this.modalWaveEditor);
      this.drawWaveformEditor();
    });
    document.getElementById("btn-open-help").addEventListener("click", () => this.openModal(this.modalHelp));

    // Audio Filter Toggle
    document.getElementById("btn-toggle-filter").addEventListener("click", () => {
      const enabled = !this.player.mixer.filter.enabled;
      this.player.mixer.setFilterLED(enabled);
      this.filterLed.classList.toggle("active", enabled);
    });

    // CRT Toggle
    document.getElementById("btn-toggle-crt").addEventListener("click", () => {
      document.getElementById("main-monitor").classList.toggle("crt-scanlines");
    });

    // Modal Close Buttons
    document.getElementById("close-jukebox").addEventListener("click", () => this.closeModal(this.modalJukebox));
    document.getElementById("close-sample-browser").addEventListener("click", () => this.closeModal(this.modalSampleBrowser));
    document.getElementById("close-wave-editor").addEventListener("click", () => this.closeModal(this.modalWaveEditor));
    document.getElementById("close-disk-ops").addEventListener("click", () => this.closeModal(this.modalDiskOps));
    document.getElementById("close-help").addEventListener("click", () => this.closeModal(this.modalHelp));

    // File Input Handlers
    document.getElementById("file-mod-input").addEventListener("change", (e) => this.handleModFileUpload(e));
    document.getElementById("file-sample-input").addEventListener("change", (e) => this.handleSampleFileUpload(e));
    document.getElementById("btn-export-mod-file").addEventListener("click", () => this.exportModFile());
    document.getElementById("btn-export-wav-file").addEventListener("click", () => this.exportWavFile());

    // Disk Tabs in Sample Browser
    const tabs = document.querySelectorAll(".disk-tab");
    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        this.currentDisk = tab.getAttribute("data-disk");
        this.renderSampleDiskTable();
      });
    });

    // Sample Search Input
    document.getElementById("sample-search-input").addEventListener("input", () => this.renderSampleDiskTable());

    // Channel Mute Badges
    for (let i = 0; i < 4; i++) {
      const badge = document.getElementById(`mute-ch${i}`);
      badge.addEventListener("click", () => {
        const ch = this.player.mixer.channels[i];
        ch.muted = !ch.muted;
        badge.classList.toggle("muted", ch.muted);
      });
    }

    // Song/Sample Name Inputs
    this.songNameInput.addEventListener("input", (e) => {
      this.player.mod.name = e.target.value.toUpperCase();
    });
    this.sampleNameInput.addEventListener("input", (e) => {
      const s = this.getCurrentSample();
      if (s) s.name = e.target.value.toUpperCase();
    });

    // Waveform Editor Controls
    this.initWaveformEditorEvents();

    // Global Tracker Keyboard Events
    window.addEventListener("keydown", (e) => this.handleKeyDown(e));

    // Player Callbacks
    this.player.onRowChange = (row, pos, pat) => {
      this.cursorRow = row;
      this.updateParamDisplays();
      this.updatePatternMatrix(false);
    };

    this.player.onSongEnd = () => {
      if (this.player.playMode === "pattern") {
        this.player.row = 0;
      }
    };
  }

  bindIncDec(incId, decId, onInc, onDec) {
    document.getElementById(incId).addEventListener("click", onInc);
    document.getElementById(decId).addEventListener("click", onDec);
  }

  openModal(modal) {
    modal.classList.remove("hidden");
  }

  closeModal(modal) {
    modal.classList.add("hidden");
  }

  getCurrentSample() {
    if (this.currentPreset >= 1 && this.currentPreset <= this.player.mod.samples.length) {
      return this.player.mod.samples[this.currentPreset - 1];
    }
    return null;
  }

  updateParamDisplays() {
    const mod = this.player.mod;
    const pos = this.player.songPos;
    const pat = mod.order[pos] || 0;
    const s = this.getCurrentSample();

    this.valPos.textContent = pos.toString().padStart(4, "0");
    this.valPat.textContent = pat.toString().padStart(4, "0");
    this.valSongLen.textContent = mod.songLength.toString().padStart(4, "0");
    this.valPreset.textContent = this.currentPreset.toString().padStart(4, "0");
    this.valSound.textContent = this.currentPreset.toString().padStart(4, "0");

    if (s) {
      this.valSampleLen.textContent = Math.floor(s.length / 2).toString().padStart(4, "0");
      this.valVolume.textContent = s.volume.toString().padStart(4, "0");
      this.valRepeat.textContent = Math.floor(s.repeatOffset / 2).toString().padStart(4, "0");
      this.valReplen.textContent = Math.max(1, Math.floor(s.repeatLength / 2)).toString().padStart(4, "0");
      this.sampleNameInput.value = s.name || `SAMPLE ${this.currentPreset}`;
    }

    this.songNameInput.value = mod.name;
    this.stepDisplay.textContent = this.cursorRow.toString().padStart(2, "0");
    this.statusBpm.textContent = this.player.bpm;
    this.statusSpeed.textContent = this.player.speed;
    this.statusOctave.textContent = this.octaveShift + 2;
    this.modFormatBadge.textContent = mod.is15Sample ? "ST-15 FORMAT" : "MOD-31 FORMAT";

    document.getElementById("target-preset-slot-label").textContent = `Preset ${this.currentPreset} (${s ? s.name : ''})`;
  }

  changePosition(delta) {
    const mod = this.player.mod;
    this.player.songPos = Math.max(0, Math.min(mod.songLength - 1, this.player.songPos + delta));
    this.updateParamDisplays();
    this.updatePatternMatrix(true);
  }

  changePattern(delta) {
    const mod = this.player.mod;
    const pos = this.player.songPos;
    const curPat = mod.order[pos] || 0;
    const newPat = Math.max(0, Math.min(mod.patterns.length - 1, curPat + delta));
    mod.order[pos] = newPat;
    this.updateParamDisplays();
    this.updatePatternMatrix(true);
  }

  changeSongLength(delta) {
    const mod = this.player.mod;
    mod.songLength = Math.max(1, Math.min(128, mod.songLength + delta));
    this.updateParamDisplays();
  }

  changePreset(delta) {
    const maxSamples = this.player.mod.numSamples || 15;
    this.currentPreset += delta;
    if (this.currentPreset < 1) this.currentPreset = maxSamples;
    if (this.currentPreset > maxSamples) this.currentPreset = 1;
    this.updateParamDisplays();
    if (this.waveCanvas && !this.modalWaveEditor.classList.contains("hidden")) {
      this.drawWaveformEditor();
    }
  }

  changeSampleLen(delta) {
    const s = this.getCurrentSample();
    if (s) {
      s.length = Math.max(0, s.length + delta);
      this.updateParamDisplays();
    }
  }

  changeVolume(delta) {
    const s = this.getCurrentSample();
    if (s) {
      s.volume = Math.max(0, Math.min(64, s.volume + delta));
      this.updateParamDisplays();
    }
  }

  changeRepeat(delta) {
    const s = this.getCurrentSample();
    if (s) {
      s.repeatOffset = Math.max(0, Math.min(s.length, s.repeatOffset + delta));
      this.updateParamDisplays();
    }
  }

  changeReplen(delta) {
    const s = this.getCurrentSample();
    if (s) {
      s.repeatLength = Math.max(2, Math.min(s.length - s.repeatOffset, s.repeatLength + delta));
      this.updateParamDisplays();
    }
  }

  togglePlaySong() {
    if (this.player.isPlaying && this.player.playMode === "song") {
      this.stopPlayback();
    } else {
      this.btnPlaySong.classList.add("playing");
      this.btnPlayPattern.classList.remove("playing");
      this.player.playSong(this.player.songPos, this.cursorRow);
    }
  }

  togglePlayPattern() {
    if (this.player.isPlaying && this.player.playMode === "pattern") {
      this.stopPlayback();
    } else {
      this.btnPlayPattern.classList.add("playing");
      this.btnPlaySong.classList.remove("playing");
      this.player.playPattern(this.player.getCurrentPatternIndex(), this.cursorRow);
    }
  }

  stopPlayback() {
    this.player.stop();
    this.btnPlaySong.classList.remove("playing");
    this.btnPlayPattern.classList.remove("playing");
    this.updatePatternMatrix(false);
  }

  toggleEditMode() {
    this.editMode = !this.editMode;
    this.btnEdit.classList.toggle("editing", this.editMode);
  }

  updatePatternMatrix(rebuildAll = false) {
    const pattern = this.player.getCurrentPattern();
    if (!pattern) return;

    if (rebuildAll || this.patternMatrix.children.length !== 64) {
      this.patternMatrix.innerHTML = "";
      for (let r = 0; r < 64; r++) {
        const rowEl = document.createElement("div");
        rowEl.className = "pattern-row";
        rowEl.id = `pat-row-${r}`;

        const numEl = document.createElement("div");
        numEl.className = "row-num";
        numEl.textContent = r.toString().padStart(2, "0");
        rowEl.appendChild(numEl);

        for (let c = 0; c < 4; c++) {
          const cellEl = document.createElement("div");
          cellEl.className = "pattern-cell";
          cellEl.dataset.row = r;
          cellEl.dataset.channel = c;

          const cell = pattern[r][c];
          const sampleHex = cell.sample.toString(16).toUpperCase().padStart(2, "0");
          const effHex = cell.effect.toString(16).toUpperCase();
          const paramHex = cell.param.toString(16).toUpperCase().padStart(2, "0");

          cellEl.innerHTML = `
            <span class="cell-note">${cell.note}</span>
            <span class="cell-hex">${sampleHex} ${effHex}${paramHex}</span>
          `;

          cellEl.addEventListener("click", () => {
            this.cursorRow = r;
            this.cursorChannel = c;
            this.updatePatternMatrix(false);
          });

          rowEl.appendChild(cellEl);
        }
        this.patternMatrix.appendChild(rowEl);
      }
    } else {
      // Update cell contents and active row highlight
      for (let r = 0; r < 64; r++) {
        const rowEl = this.patternMatrix.children[r];
        const isActive = (r === this.cursorRow);
        rowEl.classList.toggle("active-row", isActive);

        for (let c = 0; c < 4; c++) {
          const cellEl = rowEl.children[c + 1];
          const cell = pattern[r][c];
          const isCursor = isActive && (c === this.cursorChannel);
          cellEl.classList.toggle("cursor-selected", isCursor);

          const sampleHex = cell.sample.toString(16).toUpperCase().padStart(2, "0");
          const effHex = cell.effect.toString(16).toUpperCase();
          const paramHex = cell.param.toString(16).toUpperCase().padStart(2, "0");

          cellEl.innerHTML = `
            <span class="cell-note">${cell.note}</span>
            <span class="cell-hex">${sampleHex} ${effHex}${paramHex}</span>
          `;
        }
      }
    }

    // Center scrolling on active row
    const rowHeight = 24;
    const visibleOffset = 180;
    const targetY = -this.cursorRow * rowHeight + visibleOffset;
    this.patternMatrix.style.transform = `translateY(${targetY}px)`;
    this.stepDisplay.textContent = this.cursorRow.toString().padStart(2, "0");
  }

  handleKeyDown(e) {
    if (e.target.tagName === "INPUT") return;

    // Space: Toggle Play / Stop
    if (e.code === "Space") {
      e.preventDefault();
      if (this.player.isPlaying) {
        this.stopPlayback();
      } else {
        this.togglePlaySong();
      }
      return;
    }

    // Tab: Switch Channel
    if (e.code === "Tab") {
      e.preventDefault();
      this.cursorChannel = (this.cursorChannel + 1) % 4;
      this.updatePatternMatrix(false);
      return;
    }

    // Up / Down: Move row
    if (e.code === "ArrowUp") {
      e.preventDefault();
      this.cursorRow = (this.cursorRow + 63) % 64;
      this.updatePatternMatrix(false);
      return;
    }
    if (e.code === "ArrowDown") {
      e.preventDefault();
      this.cursorRow = (this.cursorRow + 1) % 64;
      this.updatePatternMatrix(false);
      return;
    }

    // Left / Right: Move channel / cursor column
    if (e.code === "ArrowLeft") {
      e.preventDefault();
      if (this.cursorCol > 0) {
        this.cursorCol--;
      } else {
        this.cursorChannel = (this.cursorChannel + 3) % 4;
        this.cursorCol = 5;
      }
      this.updatePatternMatrix(false);
      return;
    }
    if (e.code === "ArrowRight") {
      e.preventDefault();
      if (this.cursorCol < 5) {
        this.cursorCol++;
      } else {
        this.cursorChannel = (this.cursorChannel + 1) % 4;
        this.cursorCol = 0;
      }
      this.updatePatternMatrix(false);
      return;
    }

    // Delete / Backspace: Erase cell
    if (e.code === "Delete" || e.code === "Backspace") {
      e.preventDefault();
      const pattern = this.player.getCurrentPattern();
      if (pattern) {
        const cell = pattern[this.cursorRow][this.cursorChannel];
        cell.note = "---";
        cell.period = 0;
        cell.sample = 0;
        cell.effect = 0;
        cell.param = 0;
        this.updatePatternMatrix(false);
      }
      return;
    }

    // Piano Note Keys (Z, S, X, D, C, V, G, B, H, N, J, M, Q, 2, W, 3, E, R...)
    const noteName = KEYBOARD_NOTE_MAP[e.code];
    if (noteName) {
      e.preventDefault();
      const period = noteNameToPeriod(noteName);
      
      // Live audio preview of the triggered note
      this.player.previewNote(this.currentPreset, period, 64, this.cursorChannel);

      // In edit mode, record note into pattern cell
      if (this.editMode) {
        const pattern = this.player.getCurrentPattern();
        if (pattern) {
          const cell = pattern[this.cursorRow][this.cursorChannel];
          cell.note = noteName;
          cell.period = period;
          cell.sample = this.currentPreset;
          this.cursorRow = (this.cursorRow + 1) % 64;
          this.updatePatternMatrix(false);
        }
      }
      return;
    }

    // Hex Digit Keys (0-9, A-F) for Effect / Instrument editing
    if (/^[0-9a-fA-F]$/.test(e.key) && this.editMode) {
      e.preventDefault();
      const hexVal = parseInt(e.key, 16);
      const pattern = this.player.getCurrentPattern();
      if (pattern) {
        const cell = pattern[this.cursorRow][this.cursorChannel];
        if (this.cursorCol === 1) { // Sample Hi
          cell.sample = ((hexVal & 0x01) << 4) | (cell.sample & 0x0F);
        } else if (this.cursorCol === 2) { // Sample Lo
          cell.sample = (cell.sample & 0x10) | (hexVal & 0x0F);
        } else if (this.cursorCol === 3) { // Effect
          cell.effect = hexVal & 0x0F;
        } else if (this.cursorCol === 4) { // Param Hi
          cell.param = (hexVal << 4) | (cell.param & 0x0F);
        } else if (this.cursorCol === 5) { // Param Lo
          cell.param = (cell.param & 0xF0) | hexVal;
        }
        this.updatePatternMatrix(false);
      }
    }
  }

  initPianoKeyboard() {
    const container = document.getElementById("piano-keyboard");
    container.innerHTML = "";

    const notes = [
      { n: "C-1", b: false, k: "Z" }, { n: "C#1", b: true, k: "S" },
      { n: "D-1", b: false, k: "X" }, { n: "D#1", b: true, k: "D" },
      { n: "E-1", b: false, k: "C" }, { n: "F-1", b: false, k: "V" },
      { n: "F#1", b: true, k: "G" },  { n: "G-1", b: false, k: "B" },
      { n: "G#1", b: true, k: "H" },  { n: "A-1", b: false, k: "N" },
      { n: "A#1", b: true, k: "J" },  { n: "B-1", b: false, k: "M" },

      { n: "C-2", b: false, k: "Q" }, { n: "C#2", b: true, k: "2" },
      { n: "D-2", b: false, k: "W" }, { n: "D#2", b: true, k: "3" },
      { n: "E-2", b: false, k: "E" }, { n: "F-2", b: false, k: "R" },
      { n: "F#2", b: true, k: "5" },  { n: "G-2", b: false, k: "T" },
      { n: "G#2", b: true, k: "6" },  { n: "A-2", b: false, k: "Y" },
      { n: "A#2", b: true, k: "7" },  { n: "B-2", b: false, k: "U" },

      { n: "C-3", b: false, k: "I" }, { n: "C#3", b: true, k: "9" },
      { n: "D-3", b: false, k: "O" }, { n: "D#3", b: true, k: "0" },
      { n: "E-3", b: false, k: "P" }, { n: "F-3", b: false, k: "" }
    ];

    notes.forEach(item => {
      const keyEl = document.createElement("div");
      keyEl.className = `piano-key ${item.b ? 'black-key' : 'white-key'}`;
      keyEl.innerHTML = `
        <span>${item.n}</span>
        ${item.k ? `<span class="piano-key-label">[${item.k}]</span>` : ''}
      `;

      keyEl.addEventListener("mousedown", () => {
        keyEl.classList.add("pressed");
        this.player.previewNote(this.currentPreset, item.n, 64, this.cursorChannel);
      });
      window.addEventListener("mouseup", () => keyEl.classList.remove("pressed"));

      container.appendChild(keyEl);
    });
  }

  initOscilloscopes() {
    const renderLoop = () => {
      for (let c = 0; c < 4; c++) {
        const canvas = this.scopeCanvases[c];
        const ctx = this.scopeCtxs[c];
        if (!canvas || !ctx) continue;

        const w = canvas.width;
        const h = canvas.height;
        const ch = this.player.mixer.channels[c];

        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);

        // Center line
        ctx.strokeStyle = "#1a3824";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();

        // Waveform
        const wave = ch.getWaveform();
        ctx.strokeStyle = ch.muted ? "#444444" : "#00d8f8";
        ctx.lineWidth = 2;
        ctx.beginPath();

        const step = w / wave.length;
        for (let i = 0; i < wave.length; i++) {
          const val = wave[i];
          const y = (h / 2) - val * (h / 2 - 4);
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(i * step, y);
        }
        ctx.stroke();

        // VU Peak Bar
        const vuWidth = Math.min(w, ch.vu * w * 1.5);
        ctx.fillStyle = ch.vu > 0.8 ? "#ff2020" : (ch.vu > 0.4 ? "#ffaa00" : "#00ff66");
        ctx.fillRect(0, h - 3, vuWidth, 3);
      }

      requestAnimationFrame(renderLoop);
    };

    requestAnimationFrame(renderLoop);
  }

  populateJukebox() {
    const list = document.getElementById("jukebox-song-list");
    list.innerHTML = "";

    this.songsManifest.forEach(song => {
      const card = document.createElement("div");
      card.className = "jukebox-card";
      if (song.filename === this.loadedModName) card.classList.add("current");

      card.innerHTML = `
        <div class="jukebox-card-title">🎵 ${song.title}</div>
        <div class="jukebox-card-meta">
          <strong>${song.author}</strong> (${song.year})<br>
          Size: ${Math.round(song.size / 1024)} KB | ${song.format}
        </div>
        <div class="jukebox-btn-row">
          <button class="amiga-btn tool-btn" style="flex: 1;">LOAD & PLAY</button>
        </div>
      `;

      card.addEventListener("click", () => {
        this.loadSongByFilename(song.filename, true);
        this.closeModal(this.modalJukebox);
      });

      list.appendChild(card);
    });
  }

  async loadSongByFilename(filename, autoPlay = false) {
    try {
      this.loadedModName = filename;
      const resp = await fetch(`assets/mods/${filename}`);
      const buffer = await resp.arrayBuffer();
      const mod = ModBinary.parse(buffer);
      this.player.loadMod(mod);
      this.currentPreset = 1;
      this.cursorRow = 0;
      this.updateParamDisplays();
      this.updatePatternMatrix(true);

      if (autoPlay) {
        this.togglePlaySong();
      }
    } catch (e) {
      console.error(`Failed to load MOD ${filename}:`, e);
    }
  }

  renderSampleDiskTable() {
    const tbody = document.getElementById("sample-disk-tbody");
    tbody.innerHTML = "";

    const search = (document.getElementById("sample-search-input").value || "").toLowerCase();
    const filtered = this.samplesManifest.filter(s => 
      s.disk === this.currentDisk && (!search || s.name.toLowerCase().includes(search))
    );

    filtered.slice(0, 100).forEach(s => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${s.name}</strong></td>
        <td>${s.length} bytes</td>
        <td>${s.loopStart}</td>
        <td>${s.loopLength}</td>
        <td>
          <button class="amiga-btn tool-btn btn-preview-sample" style="display:inline-block; margin-right:4px;">▶ PREVIEW</button>
          <button class="amiga-btn tool-btn btn-load-sample-slot" style="display:inline-block;">LOAD INTO PRESET</button>
        </td>
      `;

      row.querySelector(".btn-preview-sample").addEventListener("click", () => this.previewRawSample(s.path));
      row.querySelector(".btn-load-sample-slot").addEventListener("click", () => {
        this.loadRawSampleIntoPreset(s, this.currentPreset);
        this.closeModal(this.modalSampleBrowser);
      });

      tbody.appendChild(row);
    });
  }

  async previewRawSample(path) {
    try {
      const resp = await fetch(path);
      const buf = await resp.arrayBuffer();
      const int8View = new Int8Array(buf);
      const floatArr = new Float32Array(int8View.length);
      for (let i = 0; i < int8View.length; i++) {
        floatArr[i] = int8View[i] / 128.0;
      }

      this.player.initAudio();
      this.player.mixer.channels[0].trigger(floatArr, floatArr.length, 0, 2, 428, 64, 0);
    } catch (e) {
      console.error("Failed to preview sample:", e);
    }
  }

  async loadRawSampleIntoPreset(meta, presetSlot) {
    try {
      const resp = await fetch(meta.path);
      const buf = await resp.arrayBuffer();
      const int8View = new Int8Array(buf);
      const floatArr = new Float32Array(int8View.length);
      for (let i = 0; i < int8View.length; i++) {
        floatArr[i] = int8View[i] / 128.0;
      }

      const s = this.player.mod.samples[presetSlot - 1];
      if (s) {
        s.name = meta.name.toUpperCase();
        s.length = floatArr.length;
        s.repeatOffset = meta.loopStart;
        s.repeatLength = meta.loopLength || 2;
        s.volume = 64;
        s.data = floatArr;
        this.updateParamDisplays();
      }
    } catch (e) {
      console.error("Failed to load sample into preset:", e);
    }
  }

  initWaveformEditorEvents() {
    if (!this.waveCanvas) return;

    this.waveCanvas.addEventListener("mousedown", (e) => {
      this.isDrawingWave = true;
      this.drawWavePoint(e);
    });
    this.waveCanvas.addEventListener("mousemove", (e) => {
      if (this.isDrawingWave) this.drawWavePoint(e);
    });
    window.addEventListener("mouseup", () => this.isDrawingWave = false);

    document.getElementById("btn-wave-play").addEventListener("click", () => {
      this.player.previewNote(this.currentPreset, "C-2", 64, 0);
    });

    document.getElementById("btn-gen-sine").addEventListener("click", () => this.generateSynthWave("sine"));
    document.getElementById("btn-gen-square").addEventListener("click", () => this.generateSynthWave("square"));
    document.getElementById("btn-gen-saw").addEventListener("click", () => this.generateSynthWave("saw"));
    document.getElementById("btn-gen-noise").addEventListener("click", () => this.generateSynthWave("noise"));
    document.getElementById("btn-wave-normalize").addEventListener("click", () => this.normalizeSample());
    document.getElementById("btn-wave-clear").addEventListener("click", () => this.clearSample());
  }

  drawWavePoint(e) {
    const rect = this.waveCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(this.waveCanvas.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(this.waveCanvas.height, e.clientY - rect.top));

    const s = this.getCurrentSample();
    if (!s || s.length === 0) {
      // Allocate 512 bytes if empty
      s.length = 512;
      s.data = new Float32Array(512);
      s.repeatOffset = 0;
      s.repeatLength = 512;
    }

    const sampleIdx = Math.floor((x / this.waveCanvas.width) * s.length);
    const sampleVal = 1.0 - (y / (this.waveCanvas.height / 2));
    if (sampleIdx >= 0 && sampleIdx < s.length) {
      s.data[sampleIdx] = Math.max(-1.0, Math.min(1.0, sampleVal));
    }
    this.drawWaveformEditor();
  }

  generateSynthWave(type) {
    const s = this.getCurrentSample();
    if (!s) return;

    const len = 256;
    s.length = len;
    s.repeatOffset = 0;
    s.repeatLength = len;
    s.volume = 64;
    s.data = new Float32Array(len);

    for (let i = 0; i < len; i++) {
      const phase = (i / len) * Math.PI * 2;
      if (type === "sine") {
        s.data[i] = Math.sin(phase);
      } else if (type === "square") {
        s.data[i] = i < len / 2 ? 0.9 : -0.9;
      } else if (type === "saw") {
        s.data[i] = (i / len) * 2 - 1.0;
      } else if (type === "noise") {
        s.data[i] = Math.random() * 2 - 1.0;
      }
    }

    s.name = `${type.toUpperCase()} WAVE`;
    this.updateParamDisplays();
    this.drawWaveformEditor();
    this.player.previewNote(this.currentPreset, "C-2", 64, 0);
  }

  normalizeSample() {
    const s = this.getCurrentSample();
    if (!s || !s.data || s.length === 0) return;

    let peak = 0;
    for (let i = 0; i < s.length; i++) {
      peak = Math.max(peak, Math.abs(s.data[i]));
    }
    if (peak > 0) {
      const factor = 0.98 / peak;
      for (let i = 0; i < s.length; i++) {
        s.data[i] *= factor;
      }
    }
    this.drawWaveformEditor();
  }

  clearSample() {
    const s = this.getCurrentSample();
    if (!s) return;
    s.length = 0;
    s.repeatOffset = 0;
    s.repeatLength = 2;
    s.data = new Float32Array(0);
    s.name = "EMPTY SAMPLE";
    this.updateParamDisplays();
    this.drawWaveformEditor();
  }

  drawWaveformEditor() {
    if (!this.waveCanvas || !this.waveCtx) return;
    const w = this.waveCanvas.width;
    const h = this.waveCanvas.height;
    const ctx = this.waveCtx;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    // Center line
    ctx.strokeStyle = "#204820";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const s = this.getCurrentSample();
    if (!s || !s.data || s.length === 0) {
      ctx.fillStyle = "#666";
      ctx.font = "14px AmigaTopaz";
      ctx.fillText("NO SAMPLE DATA IN CURRENT PRESET", 20, h / 2 + 5);
      return;
    }

    // Loop Region Overlay
    if (s.repeatLength > 2) {
      const loopX1 = (s.repeatOffset / s.length) * w;
      const loopX2 = ((s.repeatOffset + s.repeatLength) / s.length) * w;
      ctx.fillStyle = "rgba(0, 100, 200, 0.25)";
      ctx.fillRect(loopX1, 0, loopX2 - loopX1, h);

      ctx.strokeStyle = "#00b0ff";
      ctx.beginPath();
      ctx.moveTo(loopX1, 0); ctx.lineTo(loopX1, h);
      ctx.moveTo(loopX2, 0); ctx.lineTo(loopX2, h);
      ctx.stroke();
    }

    // Waveform
    ctx.strokeStyle = "#00ff88";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const step = w / s.length;
    for (let i = 0; i < s.length; i++) {
      const val = s.data[i];
      const y = (h / 2) - val * (h / 2 - 8);
      if (i === 0) ctx.moveTo(0, y);
      else ctx.lineTo(i * step, y);
    }
    ctx.stroke();
  }

  async handleModFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const mod = ModBinary.parse(buffer);
    this.player.loadMod(mod);
    this.currentPreset = 1;
    this.cursorRow = 0;
    this.updateParamDisplays();
    this.updatePatternMatrix(true);
    this.closeModal(this.modalDiskOps);
  }

  async handleSampleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const int8 = new Int8Array(buffer);
    const floatArr = new Float32Array(int8.length);
    for (let i = 0; i < int8.length; i++) {
      floatArr[i] = int8[i] / 128.0;
    }

    const s = this.getCurrentSample();
    if (s) {
      s.name = file.name.replace(/\.[^/.]+$/, "").toUpperCase();
      s.length = floatArr.length;
      s.repeatOffset = 0;
      s.repeatLength = floatArr.length;
      s.data = floatArr;
      this.updateParamDisplays();
    }
  }

  exportModFile() {
    const u8 = ModBinary.exportToBuffer(this.player.mod);
    const blob = new Blob([u8], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${this.player.mod.name.toLowerCase().replace(/\s+/g, '_') || 'soundtracker'}.mod`;
    a.click();
    URL.revokeObjectURL(url);
  }

  exportWavFile() {
    const sampleRate = 44100;
    const durationSec = 60; // Render 60 seconds of song
    const totalSamples = sampleRate * durationSec;

    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);

    // Save playback position
    const oldPos = this.player.songPos;
    const oldRow = this.player.row;
    const oldPlaying = this.player.isPlaying;

    this.player.playSong(0, 0);
    const tempMixer = this.player.mixer;

    let sampleIdx = 0;
    while (sampleIdx < totalSamples) {
      if (this.player.tickSampleCounter <= 0) {
        this.player.processTick();
        this.player.tickSampleCounter = this.player.samplesPerTick;
      }
      const blockLen = Math.min(totalSamples - sampleIdx, this.player.tickSampleCounter, 2048);
      const subLeft = left.subarray(sampleIdx, sampleIdx + blockLen);
      const subRight = right.subarray(sampleIdx, sampleIdx + blockLen);

      tempMixer.renderAudioBlock(subLeft, subRight, blockLen);
      this.player.tickSampleCounter -= blockLen;
      sampleIdx += blockLen;
    }

    // Restore state
    this.player.songPos = oldPos;
    this.player.row = oldRow;
    this.player.isPlaying = oldPlaying;

    const wavBlob = ModBinary.exportToWav(left, right, sampleRate);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${this.player.mod.name.toLowerCase().replace(/\s+/g, '_') || 'soundtracker'}.wav`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// Instantiate UI when DOM is ready
window.addEventListener("DOMContentLoaded", () => {
  window.trackerApp = new TrackerUI();
});
