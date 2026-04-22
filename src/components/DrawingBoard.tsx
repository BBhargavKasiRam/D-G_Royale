import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { DrawData } from '../types';
import { Eraser, Pencil, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface DrawingBoardProps {
  socket: Socket | null;
  roomCode: string;
  isDrawer: boolean;
}

const COLORS = [
  '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', 
  '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#8b4513'
];

const SIZES = [2, 5, 10, 15, 20];

export const DrawingBoard: React.FC<DrawingBoardProps> = ({ socket, roomCode, isDrawer }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#000000');
  const [size, setSize] = useState(5);
  const [isErasing, setIsErasing] = useState(false);
  const lastPos = useRef<{ x: number, y: number } | null>(null);

  const draw = useCallback((data: DrawData) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.strokeStyle = data.isErasing ? '#ffffff' : data.color;
    ctx.lineWidth = data.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    if (data.lastX !== null && data.lastY !== null) {
      ctx.moveTo(data.lastX, data.lastY);
    } else {
      ctx.moveTo(data.x, data.y);
    }
    
    ctx.lineTo(data.x, data.y);
    ctx.stroke();
  }, []);

  useEffect(() => {
    if (!socket) return;
    
    socket.on('draw_data', draw);
    socket.on('clear_canvas', () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    });

    return () => {
      socket.off('draw_data');
      socket.off('clear_canvas');
    };
  }, [socket, draw]);

  // Adjust canvas size to parent
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const parent = canvas?.parentElement;
      if (canvas && parent) {
        // We probably want to keep a fixed internal ratio or size to avoid distortion during drawing sync
        // For simplicity, we'll use a fixed size that fits well
        canvas.width = 800;
        canvas.height = 600;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer) return;
    setIsDrawing(true);
    const pos = getMousePos(e);
    lastPos.current = pos;
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer || !isDrawing) return;
    const pos = getMousePos(e);
    const data: DrawData = {
      ...pos,
      lastX: lastPos.current?.x ?? null,
      lastY: lastPos.current?.y ?? null,
      color,
      size,
      isErasing
    };

    draw(data);
    socket?.emit('draw', { roomCode, data });
    lastPos.current = pos;
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
    lastPos.current = null;
  };

  const getMousePos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    // Calculate scaling if CSS size differs from internal canvas size
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const clearCanvas = () => {
    if (!isDrawer) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      socket?.emit('clear_canvas', roomCode);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
      <div className="relative aspect-[4/3] w-full canvas-container bg-white border border-white/20">
        <canvas
          ref={canvasRef}
          className={cn("w-full h-full block bg-white cursor-crosshair", !isDrawer && "cursor-default")}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
        />
        {!isDrawer && (
          <div className="absolute inset-0 bg-transparent pointer-events-none" />
        )}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <div className="p-2 glass text-[10px] font-bold text-white uppercase tracking-tighter shadow-sm">
            Canvas API v2.0
          </div>
        </div>
      </div>

      {isDrawer && (
        <div className="flex flex-wrap items-center justify-center gap-6 p-4 glass shadow-xl">
          <div className="flex items-center gap-4">
            <div className="flex gap-2 p-1 bg-white/5 rounded-lg border border-white/10">
              <button 
                onClick={() => setIsErasing(false)}
                className={cn("p-2 rounded-md transition-all", !isErasing ? "bg-white text-indigo-900" : "text-white/60 hover:text-white")}
                title="Pencil"
              >
                <Pencil size={20} />
              </button>
              <button 
                onClick={() => setIsErasing(true)}
                className={cn("p-2 rounded-md transition-all", isErasing ? "bg-white text-indigo-900" : "text-white/60 hover:text-white")}
                title="Eraser"
              >
                <Eraser size={20} />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => { setColor(c); setIsErasing(false); }}
                  className={cn(
                    "w-7 h-7 rounded-full border-2 border-white transition-transform hover:scale-110",
                    color === c && !isErasing ? "opacity-100 scale-125 shadow-lg" : "opacity-40 border-none"
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="h-8 w-px bg-white/20"></div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-3">
                {SIZES.map(s => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={cn(
                      "rounded-full transition-all flex items-center justify-center",
                      size === s ? "bg-indigo-400" : "bg-white/20 hover:bg-white/40"
                    )}
                    style={{ width: s + 4, height: s + 4 }}
                  >
                    <div className="w-1 h-1 bg-white rounded-full" style={{ width: s/2, height: s/2 }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="h-8 w-px bg-white/20"></div>

            <button
              onClick={clearCanvas}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
            >
              Clear Board
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
