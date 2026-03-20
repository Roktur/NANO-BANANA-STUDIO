import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';

interface MaskCanvasProps {
  width: number;
  height: number;
  brushSize: number;
  brushColor: string;
  command: 'undo' | 'redo' | 'clear' | null;
  onCommandComplete: () => void;
}

interface MaskCanvasRef {
  getMaskDataURL: () => string;
  clear: () => void;
  undo: () => void;
  redo: () => void;
}

const MaskCanvas = forwardRef<MaskCanvasRef, MaskCanvasProps>(({
  width,
  height,
  brushSize,
  brushColor,
  command,
  onCommandComplete,
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context) {
        contextRef.current = context;
        if (historyIndex === -1) {
            // Initialize with a blank state
            const initialImageData = context.getImageData(0, 0, width, height);
            setHistory([initialImageData]);
            setHistoryIndex(0);
        } else {
             // Redraw history if canvas size changes
            context.putImageData(history[historyIndex], 0, 0);
        }
    }
  }, [width, height]);

  const saveState = useCallback(() => {
    const context = contextRef.current;
    if (!context || !canvasRef.current) return;
    const imageData = context.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(imageData);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
    const context = contextRef.current;
    if (!context) return;
    
    const { offsetX, offsetY } = getCoords(event);
    context.beginPath();
    context.moveTo(offsetX, offsetY);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = brushColor;
    context.lineWidth = brushSize;
    setIsDrawing(true);
  };

  const draw = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const context = contextRef.current;
    if (!context) return;
    
    const { offsetX, offsetY } = getCoords(event);
    context.lineTo(offsetX, offsetY);
    context.stroke();
  };

  const stopDrawing = () => {
    const context = contextRef.current;
    if (!context) return;
    context.closePath();
    setIsDrawing(false);
    saveState();
  };
  
  const getCoords = (event: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if(!canvas) return { offsetX: 0, offsetY: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in event) {
        return {
            offsetX: event.touches[0].clientX - rect.left,
            offsetY: event.touches[0].clientY - rect.top,
        };
    }
    return {
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
    };
  }

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1);
    }
  }, [historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(prev => prev + 1);
    }
  }, [historyIndex, history.length]);

  const clear = useCallback(() => {
    const context = contextRef.current;
    const canvas = canvasRef.current;
    if (!context || !canvas) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    saveState();
  }, [saveState]);

  useEffect(() => {
    if (command) {
      if (command === 'undo') undo();
      else if (command === 'redo') redo();
      else if (command === 'clear') clear();
      onCommandComplete();
    }
  }, [command, undo, redo, clear, onCommandComplete]);
  
  useEffect(() => {
    const context = contextRef.current;
    if (context && history[historyIndex]) {
        context.putImageData(history[historyIndex], 0, 0);
    }
  }, [historyIndex, history]);

  useImperativeHandle(ref, () => ({
    getMaskDataURL: () => {
      const canvas = canvasRef.current;
      return canvas ? canvas.toDataURL() : '';
    },
    clear,
    undo,
    redo,
  }));

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={stopDrawing}
      className="absolute top-0 left-0 z-40"
    />
  );
});

export default MaskCanvas;
