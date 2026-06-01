import { useEffect, useRef, useState } from 'react';

interface StockVisualizerProps {
  theme?: 'light' | 'dark';
}

export default function StockVisualizer({ theme = 'dark' }: StockVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });

  // Pre-generate stable candle specs so they don't regenerate or jump around during window/touch resizes
  const candlesRef = useRef<{ wRatio: number; openOffset: number; closeOffset: number; highOffset: number; lowOffset: number; speed: number }[]>([]);

  if (candlesRef.current.length === 0) {
    const list = [];
    for (let i = 0; i < 20; i++) {
      list.push({
        wRatio: 0.35,
        openOffset: Math.random() * 80 - 40,
        closeOffset: Math.random() * 80 - 40,
        highOffset: -60 - Math.random() * 30,
        lowOffset: 60 + Math.random() * 30,
        speed: 0.01 + Math.random() * 0.02
      });
    }
    candlesRef.current = list;
  }

  // Update canvas size on container resize
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Main rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    // Define mock fund curves with distinct traits
    const lines = [
      {
        amplitude: 25,
        frequency: 0.003,
        speed: 0.015,
        color: theme === 'light' ? 'rgba(16, 185, 129, 0.75)' : '#10b981', // Emerald green
        lineWidth: 2,
        shadowColor: theme === 'light' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.4)'
      },
      {
        amplitude: 15,
        frequency: 0.005,
        speed: 0.02,
        color: theme === 'light' ? 'rgba(14, 165, 233, 0.75)' : '#0ea5e9', // Apple blue / Cyan
        lineWidth: 1.5,
        shadowColor: theme === 'light' ? 'rgba(14, 165, 233, 0.15)' : 'rgba(14, 165, 233, 0.3)'
      },
      {
        amplitude: 35,
        frequency: 0.002,
        speed: 0.01,
        color: theme === 'light' ? 'rgba(15, 23, 42, 0.25)' : '#1f2937', // Slate / Neutral
        lineWidth: 1,
        shadowColor: 'transparent'
      }
    ];

    const draw = () => {
      time += 1;
      
      const width = dimensions.width;
      const height = dimensions.height;
      if (width === 0 || height === 0) return;

      canvas.width = width;
      canvas.height = height;

      // Clear with very light backdrop overlay clear
      ctx.clearRect(0, 0, width, height);

      // 1. Draw subtle background coordinate grid
      ctx.strokeStyle = theme === 'light' ? 'rgba(15, 23, 42, 0.09)' : 'rgba(38, 47, 63, 0.09)';
      ctx.lineWidth = 1;
      const gridSize = 45;
      
      // Vertical lines
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      // Horizontal lines
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 2. Draw volume bar charts at the very bottom
      const barCount = 45;
      const barStep = width / barCount;
      for (let i = 0; i < barCount; i++) {
        // Height calculated with sine/cosine based on time for wave motion
        const modifier = Math.sin(time * 0.02 + i * 0.2) * 0.4 + 0.6;
        const barHeight = 25 * modifier + (i % 3 === 0 ? 15 : 0);
        const xPos = i * barStep + 2;
        const yPos = height - barHeight;

        // Gradient for volume bars
        const grad = ctx.createLinearGradient(0, yPos, 0, height);
        // Vary color across index to look techy
        if (i % 2 === 0) {
          grad.addColorStop(0, theme === 'light' ? 'rgba(16, 185, 129, 0.18)' : 'rgba(16, 185, 129, 0.07)');
          grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        } else {
          grad.addColorStop(0, theme === 'light' ? 'rgba(14, 165, 233, 0.15)' : 'rgba(14, 165, 233, 0.05)');
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        }

        ctx.fillStyle = grad;
        ctx.fillRect(xPos, yPos, barStep - 3, barHeight);
      }

    // 3. Draw candlestick stock modules using stable, persistent ref entries
      const candlesCount = candlesRef.current.length;
      candlesRef.current.forEach((c, index) => {
        // Animate up and down slightly based on index is funny and aesthetic
        const animOffset = Math.sin(time * c.speed + index) * 15;
        const baseHeight = height * 0.45;
        
        const open = baseHeight + c.openOffset + animOffset;
        const close = baseHeight + c.closeOffset + animOffset;
        const high = baseHeight + c.highOffset + animOffset * 1.2;
        const low = baseHeight + c.lowOffset + animOffset * 0.8;
        
        const step = width / candlesCount;
        const x = (index * step) + step / 2;
        const candleWidth = Math.min(10, step * c.wRatio);
        
        const isUp = open > close;
        ctx.strokeStyle = isUp 
          ? (theme === 'light' ? 'rgba(16, 185, 129, 0.55)' : 'rgba(16, 185, 129, 0.35)') 
          : (theme === 'light' ? 'rgba(239, 68, 68, 0.45)' : 'rgba(239, 68, 68, 0.25)');
        ctx.fillStyle = isUp 
          ? (theme === 'light' ? 'rgba(16, 185, 129, 0.32)' : 'rgba(16, 185, 129, 0.18)') 
          : (theme === 'light' ? 'rgba(239, 68, 68, 0.28)' : 'rgba(239, 68, 68, 0.15)');
        ctx.lineWidth = 1.2;

        // Draw shadow line (wick)
        ctx.beginPath();
        ctx.moveTo(x, high);
        ctx.lineTo(x, low);
        ctx.stroke();

        // Draw real body rect block
        const bodyHeight = Math.abs(open - close) || 2;
        const bodyY = Math.min(open, close);
        ctx.fillRect(x - candleWidth / 2, bodyY, candleWidth, bodyHeight);
        ctx.strokeRect(x - candleWidth / 2, bodyY, candleWidth, bodyHeight);
      });

      // 4. Draw curvy smooth mutual fund lines (simulating index charts)
      lines.forEach((line) => {
        ctx.beginPath();
        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.lineWidth;
        
        if (line.shadowColor !== 'transparent') {
          ctx.shadowColor = line.shadowColor;
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }

        // Draw continuous line coordinates across screen width
        for (let ix = 0; ix < width; ix++) {
          // Upward trending growth line model
          const growth = (ix / width) * -65; // overall trend upwards
          const baseOffset = height * 0.58 + growth;
          
          // Wave fluctuation logic
          const wave = Math.sin(ix * line.frequency + time * line.speed) * line.amplitude;
          const noise = Math.cos(ix * 0.012 - time * 0.005) * 6;
          
          const iy = baseOffset + wave + noise;

          if (ix === 0) {
            ctx.moveTo(ix, iy);
          } else {
            ctx.lineTo(ix, iy);
          }
        }
        ctx.stroke();

        // Draw pulsing endpoint dot on the active lines
        if (line.shadowColor !== 'transparent') {
          const endX = width - 25;
          const lastGrowth = (endX / width) * -65;
          const endY = (height * 0.58 + lastGrowth) + 
            Math.sin(endX * line.frequency + time * line.speed) * line.amplitude +
            Math.cos(endX * 0.012 - time * 0.005) * 6;

          ctx.beginPath();
          ctx.fillStyle = line.color;
          ctx.shadowColor = line.color;
          ctx.shadowBlur = 14;
          ctx.arc(endX, endY, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Reset style constraints
      ctx.shadowBlur = 0;

      // Request next tick
      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [dimensions]);

  return (
    <div 
      ref={containerRef} 
      className={`absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden ${theme === 'light' ? 'opacity-[0.92]' : 'opacity-[0.28]'}`}
    >
      <canvas 
        ref={canvasRef} 
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  );
}
