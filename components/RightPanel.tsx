import React from 'react';
import { ResultItem } from '../types';
import { DownloadIcon } from './icons/DownloadIcon';
import { ClearIcon } from './icons/ClearIcon';
import { SendToBackIcon } from './icons/SendToBackIcon';
import { useTranslations } from '../hooks/useTranslations';
import { UpscaleIcon } from './icons/UpscaleIcon';
import { ArchiveBoxIcon } from './icons/ArchiveBoxIcon';
import { XIcon } from './icons/XIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';

interface RightPanelProps {
  results: ResultItem[];
  selectedResultId: string | null;
  onSelectResult: (result: ResultItem) => void;
  onUseAsSource: (result: ResultItem) => void;
  onDownloadResult: (result: ResultItem) => void;
  onUpscaleAndDownload: (result: ResultItem) => void;
  onClearAll: () => void;
  isLoading: boolean;
  onDownloadAll: () => void;
  isZipping: boolean;
  isCompactView: boolean;
  onClose: () => void;
}

const RightPanel: React.FC<RightPanelProps> = ({
  results,
  selectedResultId,
  onSelectResult,
  onUseAsSource,
  onDownloadResult,
  onUpscaleAndDownload,
  onClearAll,
  isLoading,
  onDownloadAll,
  isZipping,
  isCompactView,
  onClose
}) => {
  const t = useTranslations();
  const selectedResult = results.find(r => r.id === selectedResultId);

  const getPromptText = (result: ResultItem) => {
      if (result.prompt === 'Original Image') return t.originalImage;
      if (result.prompt === 'Image Edited') return t.imageEdited;
      if (result.itemType === 'video') return t.animatedResult;
      if (result.prompt.startsWith('Magic Fill:')) return result.prompt;
      return result.prompt;
  }

  const getUseAsSourceTitle = (result: ResultItem) => {
    return result.prompt === 'Original Image' ? t.resetToThisSource : t.useAsSourceTitle;
  }

  return (
    <div className="w-full h-full flex flex-col bg-gray-800 p-4 border-l border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-300">{t.historyTitle}</h2>
        {isCompactView && (
            <button onClick={onClose} className="p-2 rounded-md hover:bg-gray-700 transition-colors -mr-2" aria-label={t.closePanel}>
                <XIcon className="w-6 h-6 text-gray-300"/>
            </button>
        )}
      </div>
      <div className="flex-grow overflow-y-auto space-y-3 pr-2 -mr-2">
        {results.length === 0 ? (
          <p className="text-gray-400 text-sm mt-4 text-center">{t.historyEmpty}</p>
        ) : (
          results.map((result) => (
            <div
              key={result.id}
              onClick={() => onSelectResult(result)}
              className={`relative group rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                selectedResultId === result.id ? 'border-yellow-400 shadow-lg' : 'border-transparent hover:border-gray-600'
              }`}
            >
              {result.itemType === 'video' && result.videoUrl ? (
                 <video 
                    src={result.videoUrl} 
                    className="w-full h-auto object-cover" 
                    autoPlay loop muted playsInline
                  />
              ) : (
                 <img 
                    src={result.imageUrl} 
                    alt={t.restoredThumbnailAlt} 
                    className="w-full h-auto object-cover" 
                  />
              )}
             
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              
              {result.modelId && (
                <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
                  <span className={`px-1.5 py-0.5 text-[9px] font-black uppercase tracking-tighter rounded border shadow-sm backdrop-blur-md ${
                    result.modelId.includes('pro') 
                      ? 'bg-purple-600/80 text-white border-purple-400/50' 
                      : result.modelId.includes('veo-3.1')
                        ? 'bg-indigo-600/80 text-white border-indigo-400/50'
                        : result.modelId.includes('3.1') 
                          ? 'bg-blue-600/80 text-white border-blue-400/50' 
                          : result.modelId.includes('veo-2.0') 
                            ? 'bg-emerald-600/80 text-white border-emerald-400/50' 
                            : 'bg-amber-500/80 text-gray-900 border-amber-300/50'
                  }`}>
                    {result.modelId.includes('pro') 
                      ? 'Pro' 
                      : result.modelId.includes('3.1') || result.modelId.includes('veo-3.1')
                        ? 'V2' 
                        : 'Base'}
                  </span>
                  {result.resolution && (
                    <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-tighter rounded border shadow-sm backdrop-blur-md bg-gray-800/80 text-gray-100 border-gray-600/50">
                      {result.resolution}
                    </span>
                  )}
                </div>
              )}

              <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2 backdrop-blur-sm">
                <p className="text-xs text-gray-100 truncate" title={result.prompt}>
                    {getPromptText(result)}
                </p>
              </div>
              
              <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                      onClick={(e) => { e.stopPropagation(); onUpscaleAndDownload(result); }}
                      title={t.upscaleAndDownloadTitle}
                      disabled={result.itemType === 'video'}
                      className="bg-gray-900/50 p-2 rounded-full text-gray-100 hover:bg-yellow-400 hover:text-gray-900 transition-all disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-gray-900/50"
                  >
                      <UpscaleIcon className="w-5 h-5" />
                  </button>
                  <button 
                      onClick={(e) => { e.stopPropagation(); onDownloadResult(result); }}
                      title={t.downloadThisImage}
                      className="bg-gray-900/50 p-2 rounded-full text-gray-100 hover:bg-yellow-400 hover:text-gray-900 transition-all"
                  >
                      <DownloadIcon className="w-5 h-5" />
                  </button>
                  <button 
                      onClick={(e) => { e.stopPropagation(); onUseAsSource(result); }}
                      title={getUseAsSourceTitle(result)}
                      disabled={result.itemType === 'video'}
                      className="bg-gray-900/50 p-2 rounded-full text-gray-100 hover:bg-yellow-400 hover:text-gray-900 transition-all disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-gray-900/50"
                  >
                      <SendToBackIcon className="w-5 h-5" />
                  </button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="mt-4 pt-4 border-t border-gray-700 space-y-3 flex-shrink-0">
        <div className="flex items-center space-x-2">
            <button
              onClick={() => selectedResult && onDownloadResult(selectedResult)}
              disabled={!selectedResult || isLoading || isZipping}
              className="flex-1 flex items-center justify-center bg-gray-700 text-gray-300 font-bold py-2 px-3 text-sm rounded-lg hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <DownloadIcon className="h-5 w-5 mr-2 flex-shrink-0" />
              <span className="truncate">{t.downloadSelectedBtn}</span>
            </button>
            <button
              onClick={() => selectedResult && onUpscaleAndDownload(selectedResult)}
              disabled={!selectedResult || isLoading || isZipping || selectedResult?.itemType === 'video'}
              className="flex-1 flex items-center justify-center bg-gray-700 text-gray-300 font-bold py-2 px-3 text-sm rounded-lg hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
                <UpscaleIcon className="h-5 w-5 mr-2 flex-shrink-0" />
                <span className="truncate">{t.upscale2xBtn}</span>
            </button>
        </div>
        <button
          onClick={onDownloadAll}
          disabled={results.length <= 1 || isLoading || isZipping}
          title={t.downloadAllTitle}
          className="w-full flex items-center justify-center bg-gray-700 text-gray-300 font-bold py-2 px-4 rounded-lg hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          {isZipping ? <SpinnerIcon className="h-5 w-5 mr-2 animate-spin" /> : <ArchiveBoxIcon className="h-5 w-5 mr-2" />}
          {t.downloadAllBtn}
        </button>
        <button
          onClick={onClearAll}
          disabled={results.length === 0 || isLoading || isZipping}
          className="w-full flex items-center justify-center bg-gray-700 text-gray-300 font-bold py-2 px-4 rounded-lg hover:bg-red-600 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-700 transition"
        >
          <ClearIcon className="h-5 w-5 mr-2" />
          {t.clearAllBtn}
        </button>
      </div>
    </div>
  );
};

export default RightPanel;