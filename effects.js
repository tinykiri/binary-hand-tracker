import { PART_COLS, setFaceData } from './particle.js';

const DENSITY = '@#%WS*oahbdpq0OZA[]{}/|()<>i!lI;:,.\' ';
const ASCII_COLS = 300;

const off = document.createElement('canvas');
const offCtx = off.getContext('2d');
const maskOff = document.createElement('canvas');
const maskCtx = maskOff.getContext('2d');

let _bgC, _bgX, _fgC, _video, _segMask;

export function initEffects(bgCanvas, bgCtx, fgCanvas, video) {
  _bgC = bgCanvas; _bgX = bgCtx; _fgC = fgCanvas; _video = video;
}

export function setSegMask(mask) { _segMask = mask; }

export function drawCamera(alpha) {
  if (_video.readyState < 2 || alpha <= 0.01) return;
  _bgX.save();
  _bgX.globalAlpha = alpha;
  _bgX.translate(_bgC.width, 0);
  _bgX.scale(-1, 1);
  _bgX.drawImage(_video, 0, 0, _bgC.width, _bgC.height);
  _bgX.restore();
}

export function drawASCII(alpha) {
  if (_video.readyState < 2 || alpha <= 0.01) return;

  const W = _bgC.width, H = _bgC.height;
  const rows = Math.round(ASCII_COLS * H / W);
  const cw = W / ASCII_COLS;
  const ch = H / rows;
  const fsz = Math.min(cw, ch) * 1.15;

  off.width = ASCII_COLS; off.height = rows;
  offCtx.save();
  offCtx.translate(ASCII_COLS, 0); offCtx.scale(-1, 1);
  offCtx.drawImage(_video, 0, 0, ASCII_COLS, rows);
  offCtx.restore();
  const data = offCtx.getImageData(0, 0, ASCII_COLS, rows).data;

  let maskData = null;
  if (_segMask) {
    maskOff.width = ASCII_COLS; maskOff.height = rows;
    maskCtx.save();
    maskCtx.translate(ASCII_COLS, 0); maskCtx.scale(-1, 1);
    maskCtx.drawImage(_segMask, 0, 0, ASCII_COLS, rows);
    maskCtx.restore();
    maskData = maskCtx.getImageData(0, 0, ASCII_COLS, rows).data;
  }

  _bgX.save();
  _bgX.font = `${fsz}px monospace`;
  _bgX.textBaseline = 'top';
  _bgX.globalAlpha = alpha;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < ASCII_COLS; c++) {
      if (maskData && maskData[(r * ASCII_COLS + c) * 4] < 100) continue;
      const i = (r * ASCII_COLS + c) * 4;
      const bright = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      const cb = Math.pow(bright, 2.0);
      if (cb < 0.1) continue;
      const ci = Math.floor((1 - cb) * (DENSITY.length - 1));
      const glyph = DENSITY[ci];
      if (glyph === ' ') continue;
      const lit = Math.floor(cb * 25 + 73);
      _bgX.fillStyle = `hsl(120,100%,${lit}%)`;
      _bgX.fillText(glyph, c * cw, r * ch);
    }
  }
  _bgX.restore();
}

function sampleCells() {
  if (_video.readyState < 2) return [];
  const W = _fgC.width, H = _fgC.height;
  const rows = Math.round(PART_COLS * H / W);
  const cw = W / PART_COLS, rh = H / rows;

  off.width = PART_COLS; off.height = rows;
  offCtx.save();
  offCtx.translate(PART_COLS, 0); offCtx.scale(-1, 1);
  offCtx.drawImage(_video, 0, 0, PART_COLS, rows);
  offCtx.restore();
  const data = offCtx.getImageData(0, 0, PART_COLS, rows).data;

  let maskData = null;
  if (_segMask) {
    maskOff.width = PART_COLS; maskOff.height = rows;
    maskCtx.save();
    maskCtx.translate(PART_COLS, 0); maskCtx.scale(-1, 1);
    maskCtx.drawImage(_segMask, 0, 0, PART_COLS, rows);
    maskCtx.restore();
    maskData = maskCtx.getImageData(0, 0, PART_COLS, rows).data;
    setFaceData(maskData, rows);
  }

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < PART_COLS; c++) {
      if (maskData && maskData[(r * PART_COLS + c) * 4] < 100) continue;
      const i = (r * PART_COLS + c) * 4;
      const bright = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      const cb = Math.pow(bright, 1.5);
      if (DENSITY[Math.floor((1 - cb) * (DENSITY.length - 1))] === ' ') continue;
      cells.push({ x: c * cw + cw / 2, y: r * rh + rh / 2 });
    }
  }
  return cells;
}

export function assignTargets(particles) {
  const cells = sampleCells();
  if (!cells.length) return;
  particles.forEach((p, i) => {
    const cell = cells[i % cells.length];
    p.targetX = cell.x;
    p.targetY = cell.y;
  });
}
