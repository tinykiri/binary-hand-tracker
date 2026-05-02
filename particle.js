export const PART_COLS = 80;

let _fgC, _fgX;
export let facePixels = null;
export let faceRows = 0;

export function setParticleContext(fgCanvas, fgCtx) {
  _fgC = fgCanvas;
  _fgX = fgCtx;
}

export function setFaceData(pixels, rows) {
  facePixels = pixels;
  faceRows = rows;
}

const DENSITY = '@#%WS*oahbdpq0OZA[]{}/|()<>i!lI;:,.\' ';

export class Particle {
  constructor() {
    this.init();
    this.targetX = _fgC.width / 2;
    this.targetY = _fgC.height / 2;
  }

  init() {
    this.x = Math.random() * _fgC.width;
    this.y = Math.random() * _fgC.height;
    this.vx = (Math.random() - 0.5) * 2.2;
    this.vy = (Math.random() - 0.5) * 2.2;
    this.ch = Math.random() < 0.88 ? (Math.random() < 0.5 ? '0' : '1')
      : String.fromCharCode(33 + Math.floor(Math.random() * 14));
    this.sz = 5 + Math.random() * 5;
    this.lit = 35 + Math.random() * 50;
    this.a = 0.5 + Math.random() * 0.5;
    this.tick = Math.floor(Math.random() * 70);
  }

  update(pa) {
    if (pa > 0.05) {
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const d = Math.hypot(dx, dy) + 0.1;
      const f = Math.min(d * 0.12, 7) * pa;
      this.vx += (dx / d) * f;
      this.vy += (dy / d) * f;
      this.vx *= 1 - pa * 0.28;
      this.vy *= 1 - pa * 0.28;
    } else {
      this.vx += (Math.random() - 0.5) * 0.4;
      this.vy += (Math.random() - 0.5) * 0.4 + 0.03;
      const spd = Math.hypot(this.vx, this.vy);
      if (spd > 4.5) { this.vx = this.vx / spd * 4.5; this.vy = this.vy / spd * 4.5; }
    }

    this.x += this.vx;
    this.y += this.vy;

    if (pa < 0.3) {
      if (this.x < -20) this.x += _fgC.width + 40;
      if (this.x > _fgC.width + 20) this.x -= _fgC.width + 40;
      if (this.y < -20) this.y += _fgC.height + 40;
      if (this.y > _fgC.height + 20) this.y -= _fgC.height + 40;
    }

    if (pa < 0.5) {
      if (--this.tick <= 0) {
        this.ch = Math.random() < 0.88 ? (Math.random() < 0.5 ? '0' : '1') : this.ch;
        this.tick = 12 + Math.floor(Math.random() * 75);
      }
    }
  }

  burst(fx, fy) {
    const dx = this.x - fx, dy = this.y - fy;
    const d = Math.hypot(dx, dy) + 0.1;
    const f = 5 + Math.random() * 8;
    this.vx = (dx / d) * f;
    this.vy = (dy / d) * f;
  }

  draw(pa) {
    if (pa > 0.1 && facePixels) {
      const mc = Math.min(PART_COLS - 1, Math.max(0, Math.floor(this.x / _fgC.width * PART_COLS)));
      const mr = Math.min(faceRows - 1, Math.max(0, Math.floor(this.y / _fgC.height * faceRows)));
      if (facePixels[(mr * PART_COLS + mc) * 4] > 100) return;
    }

    _fgX.save();
    _fgX.font = `bold ${this.sz}px monospace`;
    _fgX.globalAlpha = this.a;
    if (pa > 0.25) {
      _fgX.shadowBlur = 8 * pa;
      _fgX.shadowColor = '#00ff41';
    }
    _fgX.fillStyle = `hsl(120,100%,${this.lit}%)`;
    _fgX.fillText(this.ch, this.x, this.y);
    _fgX.restore();
  }
}
