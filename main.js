import { Particle, setParticleContext } from './particle.js';
import { initEffects, setSegMask, drawCamera, drawASCII, assignTargets } from './effects.js';

const Camera = window.Camera;
const Hands = window.Hands;


(() => {
  const bgC = document.getElementById('bg');
  const bgX = bgC.getContext('2d');
  const fgC = document.getElementById('fg');
  const fgX = fgC.getContext('2d');
  const video = document.getElementById('v');
  const hud = document.getElementById('hud');

  function resize() {
    bgC.width = fgC.width = window.innerWidth;
    bgC.height = fgC.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const N = 800;
  const PINCH_THRESH = 0.38;
  const LERP = 0.12;

  let pinchAmount = 0;
  let pinchX = 0.5, pinchY = 0.5;
  let prevPinched = false;
  let handVisible = false;
  let thumbX = -1, thumbY = -1, idxX = -1, idxY = -1;

  setParticleContext(fgC, fgX);
  initEffects(bgC, bgX, fgC, video);

  const particles = Array.from({ length: N }, () => new Particle());

  const seg = new SelfieSegmentation({
    locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${f}`
  });
  seg.setOptions({ modelSelection: 1 });
  seg.onResults(res => { setSegMask(res.segmentationMask); });

  const hands = new Hands({
    locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
  });
  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.5
  });

  hands.onResults(res => {
    if (res.multiHandLandmarks?.length) {
      const lm = res.multiHandLandmarks[0];
      handVisible = true;

      const t = lm[4], idx = lm[8], w = lm[0], m = lm[9];
      const hs = Math.hypot(w.x - m.x, w.y - m.y) + 0.001;
      const tgt = Math.hypot(t.x - idx.x, t.y - idx.y) / hs < PINCH_THRESH ? 1 : 0;

      pinchAmount += (tgt - pinchAmount) * LERP;
      pinchX = 1 - (t.x + idx.x) / 2;
      pinchY = (t.y + idx.y) / 2;

      thumbX = (1 - t.x) * fgC.width;
      thumbY = t.y * fgC.height;
      idxX = (1 - idx.x) * fgC.width;
      idxY = idx.y * fgC.height;

      if (prevPinched && tgt === 0) {
        const bx = pinchX * fgC.width, by = pinchY * fgC.height;
        particles.forEach(p => p.burst(bx, by));
      }
      prevPinched = tgt === 1;
      hud.textContent = tgt ? '[ PINCH — MATRIX ON ]' : '[ OPEN — NORMAL ]';
    } else {
      handVisible = false;
      pinchAmount *= 0.93;
      hud.textContent = 'SHOW YOUR HAND';
    }
  });

  const cam = new Camera(video, {
    onFrame: async () => {
      if (video.readyState < 2) return;
      await hands.send({ image: video });
      if (pinchAmount > 0.05) await seg.send({ image: video });
    },
    width: 1280, height: 720
  });
  cam.start().then(() => { hud.textContent = 'SHOW YOUR HAND'; });

  let frameCount = 0;

  function render() {
    requestAnimationFrame(render);
    frameCount++;
    const W = bgC.width, H = bgC.height;

    bgX.fillStyle = '#000';
    bgX.fillRect(0, 0, W, H);
    drawCamera(1 - pinchAmount);
    if (pinchAmount > 0.01) drawASCII(pinchAmount);

    if (pinchAmount > 0.05 && frameCount % 3 === 0) assignTargets(particles);

    fgX.globalCompositeOperation = 'destination-out';
    fgX.fillStyle = 'rgba(0,0,0,0.2)';
    fgX.fillRect(0, 0, W, H);
    fgX.globalCompositeOperation = 'source-over';

    for (const p of particles) {
      p.update(pinchAmount);
      p.draw(pinchAmount);
    }

    if (handVisible) {
      fgX.save();
      fgX.strokeStyle = '#00ff41';
      fgX.lineWidth = 1.5;
      fgX.globalAlpha = 0.65;
      fgX.shadowBlur = 8;
      fgX.shadowColor = '#00ff41';

      fgX.beginPath(); fgX.moveTo(thumbX, thumbY); fgX.lineTo(idxX, idxY); fgX.stroke();
      fgX.beginPath(); fgX.arc(thumbX, thumbY, 5, 0, Math.PI * 2); fgX.stroke();
      fgX.beginPath(); fgX.arc(idxX, idxY, 5, 0, Math.PI * 2); fgX.stroke();

      if (pinchAmount > 0.3) {
        const mx = (thumbX + idxX) / 2, my = (thumbY + idxY) / 2;
        fgX.globalAlpha = pinchAmount * 0.65;
        fgX.shadowBlur = 18;
        fgX.beginPath();
        fgX.arc(mx, my, 14 + Math.sin(Date.now() / 180) * 4, 0, Math.PI * 2);
        fgX.stroke();
      }
      fgX.restore();
    }
  }

  render();
})();
