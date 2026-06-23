import React, { useEffect, useRef } from 'react';

export const Waveform = ({ isActive, isSpeaking }) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const phaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const draw = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      ctx.clearRect(0, 0, width, height);

      phaseRef.current += 0.05;

      const drawSineWave = (
        amplitude,
        frequency,
        speed,
        color,
        lineWidth
      ) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';

        for (let x = 0; x < width; x++) {
          // Fade out edges
          const edgeScale = Math.sin((x / width) * Math.PI);
          const y =
            height / 2 +
            Math.sin(x * frequency + phaseRef.current * speed) *
              amplitude *
              edgeScale;

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      };

      if (isActive) {
        // Active recording: Energetic blue/green multi-layered waves
        drawSineWave(18, 0.02, 1.8, 'rgba(59, 130, 246, 0.5)', 2.5);
        drawSineWave(12, 0.03, -1.2, 'rgba(16, 185, 129, 0.4)', 2);
        drawSineWave(8, 0.015, 2.2, 'rgba(59, 130, 246, 0.2)', 1.5);
      } else if (isSpeaking) {
        // Agent speaking: Smooth violet/magenta waves
        drawSineWave(15, 0.025, 1.5, 'rgba(139, 92, 246, 0.5)', 2.5);
        drawSineWave(10, 0.035, -1.0, 'rgba(236, 72, 153, 0.4)', 2);
        drawSineWave(6, 0.018, 1.8, 'rgba(139, 92, 246, 0.2)', 1.5);
      } else {
        // Idle state: Subtle, slow "breathing" wave
        const idleAmp = 3 + Math.sin(phaseRef.current * 0.5) * 1.5;
        drawSineWave(idleAmp, 0.01, 0.4, 'rgba(255, 255, 255, 0.08)', 1.5);
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive, isSpeaking]);

  return (
    <div style={{ width: '100%', height: '60px', position: 'relative', overflow: 'hidden' }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </div>
  );
};
