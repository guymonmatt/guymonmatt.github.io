import { NOTE_NAMES, CHORD_TYPES, TONES, MAX_INVERSION } from './theory.js';

export const STEP_COUNT = 8;

// A grid of tappable step tiles. Each step is either null (a rest) or
// { rootIndex, chordTypeIndex, toneIndex, inversion }. Tapping an empty
// tile fills it (via onSelect, the caller decides with what); tapping a
// filled tile selects it for editing; tapping the selected tile again
// deselects it. Each tile also has its own lock toggle (independent of
// selection) that exempts it from randomizeAll(), so a favorite chord can
// survive re-rolling the rest of the sequence.
export class Sequencer {
  constructor({ container, onSelect, onChange }) {
    this.container = container;
    this.onSelect = onSelect || null;
    this.onChange = onChange || null;
    this.steps = new Array(STEP_COUNT).fill(null);
    this.locked = new Array(STEP_COUNT).fill(false);
    this.selectedIndex = null;
    this.playingIndex = null;
    this._build();
  }

  _build() {
    this.container.innerHTML = '';
    this.tiles = [];
    this.mainButtons = [];
    this.lockButtons = [];
    this.steps.forEach((_, i) => {
      const tile = document.createElement('div');
      tile.className = 'seq-tile';
      tile.setAttribute('role', 'listitem');

      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'seq-tile-main';
      main.addEventListener('click', () => this._onTileClick(i));

      const lock = document.createElement('button');
      lock.type = 'button';
      lock.className = 'seq-tile-lock';
      lock.textContent = '🔒';
      lock.addEventListener('click', (e) => {
        e.stopPropagation();
        this._onLockClick(i);
      });

      tile.append(main, lock);
      this.container.appendChild(tile);
      this.tiles.push(tile);
      this.mainButtons.push(main);
      this.lockButtons.push(lock);
    });
    this._renderAll();
  }

  _onTileClick(i) {
    this.selectedIndex = this.selectedIndex === i ? null : i;
    this._renderAll();
    if (this.onSelect) this.onSelect(this.selectedIndex, this.selectedIndex === null ? null : this.steps[this.selectedIndex]);
  }

  _onLockClick(i) {
    this.locked[i] = !this.locked[i];
    this._renderTile(i);
  }

  // Fill (or update) the currently-selected step. No-op if nothing selected.
  setSelectedStep(data) {
    if (this.selectedIndex === null) return;
    this.steps[this.selectedIndex] = data;
    this._renderAll();
    if (this.onChange) this.onChange(this.steps);
  }

  clearSelectedStep() {
    if (this.selectedIndex === null) return;
    this.steps[this.selectedIndex] = null;
    this._renderAll();
    if (this.onChange) this.onChange(this.steps);
  }

  // Fills unlocked slots with their own random chord (root, type, tone,
  // inversion); locked slots are always left untouched. `density` (0-1) is
  // the chance an unlocked slot gets filled at all — the rest become rests
  // (null), so lower values leave gaps in the sequence. Deselects whatever
  // was being edited, since its tile's contents may have just changed out
  // from under it.
  randomizeAll(density = 1) {
    this.steps = this.steps.map((step, i) => {
      if (this.locked[i]) return step;
      if (Math.random() >= density) return null;
      return {
        rootIndex: Math.floor(Math.random() * NOTE_NAMES.length),
        chordTypeIndex: Math.floor(Math.random() * CHORD_TYPES.length),
        toneIndex: Math.floor(Math.random() * TONES.length),
        inversion: Math.floor(Math.random() * (MAX_INVERSION + 1)),
      };
    });
    this.selectedIndex = null;
    this._renderAll();
    if (this.onSelect) this.onSelect(null, null);
    if (this.onChange) this.onChange(this.steps);
  }

  setPlayingIndex(i) {
    this.playingIndex = i;
    this._renderAll();
  }

  _renderAll() {
    this.tiles.forEach((_, i) => this._renderTile(i));
  }

  _renderTile(i) {
    const tile = this.tiles[i];
    const main = this.mainButtons[i];
    const lock = this.lockButtons[i];
    const step = this.steps[i];
    tile.classList.toggle('is-selected', i === this.selectedIndex);
    tile.classList.toggle('is-playing', i === this.playingIndex);
    lock.classList.toggle('is-locked', this.locked[i]);
    lock.setAttribute('aria-pressed', String(this.locked[i]));
    lock.setAttribute('aria-label', this.locked[i] ? `Unlock step ${i + 1}` : `Lock step ${i + 1}`);

    if (step) {
      const hue = Math.round((step.rootIndex / 12) * 360);
      const chordName = `${NOTE_NAMES[step.rootIndex]} ${CHORD_TYPES[step.chordTypeIndex].name}`;
      const toneName = TONES[step.toneIndex].short;
      const inversion = step.inversion || 0;
      const toneLabel = inversion ? `${toneName} · inv ${inversion}` : toneName;
      tile.classList.add('is-filled');
      tile.style.setProperty('--tile-hue', String(hue));
      main.innerHTML = '';
      const chordSpan = document.createElement('span');
      chordSpan.className = 'seq-tile-chord';
      chordSpan.textContent = chordName;
      const toneSpan = document.createElement('span');
      toneSpan.className = 'seq-tile-tone';
      toneSpan.textContent = toneLabel;
      main.append(chordSpan, toneSpan);
      main.setAttribute('aria-label', `Step ${i + 1}, ${chordName}, ${toneLabel}`);
    } else {
      tile.classList.remove('is-filled');
      tile.style.removeProperty('--tile-hue');
      main.innerHTML = '';
      const emptySpan = document.createElement('span');
      emptySpan.className = 'seq-tile-empty';
      emptySpan.textContent = '+';
      main.append(emptySpan);
      main.setAttribute('aria-label', `Step ${i + 1}, empty`);
    }
  }
}
