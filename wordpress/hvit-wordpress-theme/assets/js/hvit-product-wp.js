(() => {
  const canvas = document.getElementById('wpTurn');
  const spin = document.getElementById('spin');
  if (!canvas || !spin) return;
  const ctx = canvas.getContext('2d');
  const frames = new Array(96);
  let frame = 0, dragging = false, lastX = 0;
  function draw(index) {
    frame = (Math.round(index) + frames.length) % frames.length;
    const image = frames[frame];
    if (image?.complete) ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const deg = document.getElementById('deg');
    if (deg) deg.textContent = `${String(Math.round(frame / frames.length * 360)).padStart(3, '0')}°`;
  }
  for (let i = 0; i < frames.length; i += 1) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => { frames[i] = image; if (i === 0) draw(0); };
    image.src = `${window.HVIT_ASSET_BASE}turn-${String(i).padStart(3, '0')}.webp`;
  }
  spin.addEventListener('pointerdown', (event) => { dragging = true; lastX = event.clientX; spin.setPointerCapture(event.pointerId); });
  spin.addEventListener('pointermove', (event) => { if (!dragging) return; const delta = event.clientX - lastX; if (Math.abs(delta) > 2) { draw(frame + delta * .22); lastX = event.clientX; } });
  spin.addEventListener('pointerup', () => { dragging = false; });
  spin.addEventListener('pointercancel', () => { dragging = false; });
})();
