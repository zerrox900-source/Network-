(function() {
  // Prevent duplicate insertion
  if (document.getElementById('snowCanvas')) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'snowCanvas';
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.zIndex = '-999'; // Behind all page content
  canvas.style.pointerEvents = 'none';
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  let width = window.innerWidth;
  let height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;

  window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  });

  const numFlakes = 180;
  const flakes = [];
  
  // Initialize flakes with 3D depth features (closer are larger, faster, and more visible)
  for (let i = 0; i < numFlakes; i++) {
    const size = Math.random() * 3 + 0.8; // size between 0.8px and 3.8px
    flakes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: size,
      // Faster speed for larger flakes
      speed: (size * 0.7) + (Math.random() * 0.8 + 0.4),
      // Muted opacity for smaller flakes
      opacity: (size / 3.8) * 0.7 + 0.2,
      // Slight base horizontal drift
      drift: Math.random() * 0.6 - 0.3,
      // Shift cycle for organic swinging motion
      angle: Math.random() * Math.PI * 2
    });
  }

  let time = 0;
  function draw() {
    ctx.clearRect(0, 0, width, height);
    time += 0.01;

    // Draw all flakes
    for (let i = 0; i < numFlakes; i++) {
      const f = flakes[i];
      
      // Calculate wind drift using sine wave
      const wind = Math.sin(time + f.angle) * 0.4;

      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2, true);
      ctx.fill();

      // Update positions
      f.y += f.speed;
      f.x += f.drift + wind;

      // Wrap horizontal movements
      if (f.x > width + 5) {
        f.x = -5;
      } else if (f.x < -5) {
        f.x = width + 5;
      }

      // Reset flake when it falls below the viewport
      if (f.y > height + 5) {
        flakes[i] = {
          x: Math.random() * width,
          y: -5,
          r: f.r,
          speed: f.speed,
          opacity: f.opacity,
          drift: f.drift,
          angle: f.angle
        };
      }
    }
    requestAnimationFrame(draw);
  }
  
  draw();
})();
