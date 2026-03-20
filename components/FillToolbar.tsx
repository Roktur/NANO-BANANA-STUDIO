import React from 'react';
import { useTranslations } from '../hooks/useTranslations';
import { CheckIcon } from './icons/CheckIcon';
import { XIcon } from './icons/XIcon';
import { UndoIcon } from './icons/UndoIcon';
import { RedoIcon } from './icons/RedoIcon';
import { TrashIcon } from './icons/TrashIcon';

import { GripVerticalIcon } from './icons/GripVerticalIcon';

interface FillToolbarProps {
  prompt: string;
  setPrompt: (prompt: string) => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  onApply: () => void;
  onCancel: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onDragStart?: (e: React.MouseEvent) => void;
}

const FillToolbar: React.FC<FillToolbarProps> = ({
  prompt,
  setPrompt,
  brushSize,
  setBrushSize,
  onApply,
  onCancel,
  onUndo,
  onRedo,
  onClear,
  onDragStart,
}) => {
  const t = useTranslations();

  return (
    <div className="flex items-center gap-2 p-2 bg-gray-900/90 backdrop-blur-md rounded-2xl border border-white/10 shadow-2xl pointer-events-auto">
      <div 
        className="p-1 cursor-grab active:cursor-grabbing text-white/40 hover:text-white/80 transition-colors"
        onMouseDown={onDragStart}
      >
        <GripVerticalIcon className="w-5 h-5" />
      </div>

      <div className="flex items-center gap-1 border-r border-white/10 pr-2 mr-1">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t.magicFillPromptPlaceholder}
          className="bg-white/5 border border-white/10 rounded-xl py-2 px-4 text-white placeholder:text-white/30 focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 outline-none transition-all w-64 text-sm"
        />
      </div>

      <div className="flex items-center gap-3 px-2 border-r border-white/10">
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-[10px] text-white/40 uppercase font-bold tracking-wider">
            <span>{t.brushSizeLabel}</span>
            <span>{brushSize}px</span>
          </div>
          <input
            type="range"
            min="5"
            max="100"
            step="1"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-24 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 px-1 border-r border-white/10">
        <button 
          title={t.undoBtnTitle} 
          onClick={onUndo} 
          className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-xl transition-all"
        >
          <UndoIcon className="w-5 h-5"/>
        </button>
        <button 
          title={t.redoBtnTitle} 
          onClick={onRedo} 
          className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-xl transition-all"
        >
          <RedoIcon className="w-5 h-5"/>
        </button>
        <button 
          title={t.clearMaskBtnTitle} 
          onClick={onClear} 
          className="p-2 text-white/60 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
        >
          <TrashIcon className="w-5 h-5"/>
        </button>
      </div>

      <div className="flex items-center gap-2 pl-1">
        <button 
          title={t.cancelBtn} 
          onClick={onCancel} 
          className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-xl transition-all"
        >
          <XIcon className="w-5 h-5"/>
        </button>
        <button 
          title={t.applyBtn} 
          onClick={onApply} 
          disabled={!prompt.trim()} 
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-white/5 disabled:text-white/20 text-gray-900 font-bold rounded-xl transition-all shadow-lg shadow-amber-500/20"
        >
          <CheckIcon className="w-5 h-5"/>
          <span className="text-xs uppercase tracking-wider">{t.applyBtn}</span>
        </button>
      </div>
    </div>
  );
};

export default FillToolbar;
