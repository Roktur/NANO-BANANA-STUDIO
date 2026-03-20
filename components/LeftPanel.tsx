

import React, { useRef, useState, useCallback, useEffect } from 'react';
import ImageUploader from './ImageUploader';
import { 
    PRESET_PROMPTS, 
    REIMAGINE_PRESET_PROMPTS, 
    ANIMATE_PRESET_PROMPTS,
    COLOR_PRESET_PROMPTS,
    REMOVE_BG_PRESET_PROMPTS,
    EXPERIMENTAL_PRESET_PROMPTS,
    EXPERIMENTAL_REIMAGINE_PRESET_PROMPTS,
    EXPERIMENTAL_ANIMATE_PRESET_PROMPTS,
    EXPERIMENTAL_COLOR_PRESET_PROMPTS,
    EXPERIMENTAL_REMOVE_BG_PRESET_PROMPTS,
    IMAGE_MODELS,
    VIDEO_MODELS,
    VIDEO_RESOLUTION_OPTIONS
} from '../constants';
import { RestoreIcon } from './icons/RestoreIcon';
import { ResetIcon } from './icons/ResetIcon';
import { PlusIcon } from './icons/PlusIcon';
import { SaveIcon } from './icons/SaveIcon';
import { TrashIcon } from './icons/TrashIcon';
import { useTranslations } from '../hooks/useTranslations';
import { PromptMode, CustomPrompt } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { SettingsIcon } from './icons/SettingsIcon';
import { EnhanceIcon } from './icons/EnhanceIcon';
import { XIcon } from './icons/XIcon';
import { StarIcon } from './icons/StarIcon';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { ChevronRightIcon } from './icons/ChevronRightIcon';

interface LeftPanelProps {
  onImageUpload: (imageDataUrl: string, mimeType: string) => void;
  processingImageUrl: string | null;
  prompt: string;
  setPrompt: React.Dispatch<React.SetStateAction<string>>;
  onProcess: () => void;
  isLoading: boolean;
  hasImage: boolean;
  onReset: () => void;
  isProcessingOriginal: boolean;
  customPrompts: CustomPrompt[];
  onAddCustomPrompt: (prompt: string) => void;
  onDeleteCustomPrompt: (promptId: string) => void;
  promptMode: PromptMode;
  setPromptMode: (mode: PromptMode) => void;
  isEditing: boolean;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  isQuotaLimited: boolean;
  quotaCooldownRemaining: number;
  isCompactView: boolean;
  onClose: () => void;
  showExperimentalPresets: boolean;
  isPromptSavable: boolean;
  selectedImageModel: string;
  setSelectedImageModel: (model: string) => void;
  selectedVideoModel: string;
  setSelectedVideoModel: (model: string) => void;
  selectedResolution: string;
  setSelectedResolution: (res: string) => void;
}

const LeftPanel: React.FC<LeftPanelProps> = ({
  onImageUpload,
  processingImageUrl,
  prompt,
  setPrompt,
  onProcess,
  isLoading,
  hasImage,
  onReset,
  isProcessingOriginal,
  customPrompts,
  onAddCustomPrompt,
  onDeleteCustomPrompt,
  promptMode,
  setPromptMode,
  isEditing,
  onOpenSettings,
  onOpenAbout,
  isQuotaLimited,
  quotaCooldownRemaining,
  isCompactView,
  onClose,
  showExperimentalPresets,
  isPromptSavable,
  selectedImageModel,
  setSelectedImageModel,
  selectedVideoModel,
  setSelectedVideoModel,
  selectedResolution,
  setSelectedResolution
}) => {
  const t = useTranslations();
  const { language } = useLanguage();

  const handleModelSelect = async (modelId: string, isVideo: boolean = false) => {
    if (isVideo) {
      setSelectedVideoModel(modelId);
    } else {
      setSelectedImageModel(modelId);
    }

    // Check if it's a paid model and if we need to prompt for an API key
    const isPaid = modelId.includes('3.1') || modelId.includes('pro');
    if (isPaid && window.aistudio) {
      try {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await window.aistudio.openSelectKey();
        }
      } catch (e) {
        console.error("Error checking/opening API key dialog:", e);
      }
    }
  };
  
  useEffect(() => {
    const modelId = promptMode === 'animate' ? selectedVideoModel : selectedImageModel;
    import('../services/geminiService').then(m => m.checkApiKey(modelId));
  }, [selectedImageModel, selectedVideoModel, promptMode]);

  useEffect(() => {
    if (promptMode === 'animate') {
      if (!['720p', '1080p'].includes(selectedResolution)) {
        setSelectedResolution('720p');
      }
    } else {
      if (selectedImageModel.includes('pro')) {
        // Pro models only support 1K, 2K, 4K
        if (!['1K', '2K', '4K'].includes(selectedResolution)) {
          setSelectedResolution('1K');
        }
      } else if (selectedImageModel.includes('3.1')) {
        // Nano Banana 2 (3.1) supports 512px, 1K, 2K, 4K
        if (!['512px', '1K', '2K', '4K'].includes(selectedResolution)) {
          setSelectedResolution('1K');
        }
      } else {
        // Base model (2.5) doesn't use resolution in the same way but we keep 1K as default
        if (!['512px', '1K', '2K', '4K'].includes(selectedResolution)) {
          setSelectedResolution('1K');
        }
      }
    }
  }, [selectedImageModel, selectedVideoModel, promptMode, selectedResolution, setSelectedResolution]);
  
  const getPresetsForMode = useCallback(() => {
    switch(promptMode) {
        case 'retouch':
            return showExperimentalPresets 
                ? [...PRESET_PROMPTS, ...EXPERIMENTAL_PRESET_PROMPTS] 
                : PRESET_PROMPTS;
        case 'reimagine':
            return showExperimentalPresets
                ? [...REIMAGINE_PRESET_PROMPTS, ...EXPERIMENTAL_REIMAGINE_PRESET_PROMPTS]
                : REIMAGINE_PRESET_PROMPTS;
        case 'animate':
            return showExperimentalPresets
                ? [...ANIMATE_PRESET_PROMPTS, ...EXPERIMENTAL_ANIMATE_PRESET_PROMPTS]
                : ANIMATE_PRESET_PROMPTS;
        case 'color':
            return showExperimentalPresets
                ? [...COLOR_PRESET_PROMPTS, ...EXPERIMENTAL_COLOR_PRESET_PROMPTS]
                : COLOR_PRESET_PROMPTS;
        case 'removeBg':
            return showExperimentalPresets
                ? [...REMOVE_BG_PRESET_PROMPTS, ...EXPERIMENTAL_REMOVE_BG_PRESET_PROMPTS]
                : REMOVE_BG_PRESET_PROMPTS;
        default:
            return [];
    }
  }, [promptMode, showExperimentalPresets]);

  const currentPresets = getPresetsForMode();
  
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({ canScrollLeft: false, canScrollRight: false });

  const checkScroll = useCallback(() => {
    const el = tabsContainerRef.current;
    if (el) {
        const tolerance = 2;
        const canScrollLeft = el.scrollLeft > tolerance;
        const canScrollRight = el.scrollLeft < el.scrollWidth - el.clientWidth - tolerance;
        
        if (canScrollLeft !== scrollState.canScrollLeft || canScrollRight !== scrollState.canScrollRight) {
            setScrollState({ canScrollLeft, canScrollRight });
        }
    }
  }, [scrollState.canScrollLeft, scrollState.canScrollRight]);

  useEffect(() => {
    const el = tabsContainerRef.current;
    if (el) {
        const timer = setTimeout(checkScroll, 50);
        window.addEventListener('resize', checkScroll);
        
        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', checkScroll);
        };
    }
  }, [checkScroll, currentPresets, isCompactView]);
  
  const handleScroll = (amount: number) => {
    tabsContainerRef.current?.scrollBy({ left: amount, behavior: 'smooth' });
  };
  
  const isExperimental = (presetId: string) => {
    return EXPERIMENTAL_PRESET_PROMPTS.some(p => p.id === presetId) ||
           EXPERIMENTAL_REIMAGINE_PRESET_PROMPTS.some(p => p.id === presetId) ||
           EXPERIMENTAL_ANIMATE_PRESET_PROMPTS.some(p => p.id === presetId) ||
           EXPERIMENTAL_COLOR_PRESET_PROMPTS.some(p => p.id === presetId) ||
           EXPERIMENTAL_REMOVE_BG_PRESET_PROMPTS.some(p => p.id === presetId);
  };

  const getButtonText = () => {
    if (isQuotaLimited) {
      return `${t.quotaLimitReached} (${quotaCooldownRemaining}s)`;
    }
    if (isLoading) {
      return promptMode === 'animate' ? t.animatingMessage : t.processingBtn;
    }
    return promptMode === 'animate' ? t.animateBtn : t.processImageBtn;
  };
  
  const getButtonIcon = () => {
    if (promptMode === 'animate') {
        return <EnhanceIcon className="h-5 w-5 mr-2" />;
    }
    return <RestoreIcon className="h-5 w-5 mr-2"/>;
  };

  const titleParts = t.appTitle.split(/(V\s[\d\.]+)/);
  const mainTitle = titleParts[0].trim();
  const version = titleParts[1];

  const TabButton: React.FC<{mode: PromptMode, label: string}> = ({mode, label}) => (
     <button 
        onClick={() => setPromptMode(mode)}
        className={`flex-shrink-0 px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${promptMode === mode ? 'text-yellow-300 border-b-2 border-yellow-300' : 'text-gray-400 hover:text-gray-100'}`}
    >
        {label}
    </button>
  );

  return (
    <div className="w-full h-full flex flex-col bg-gray-800 p-6 border-r border-gray-700 space-y-6">
      <header className="flex items-start justify-between gap-4">
        <button onClick={onOpenAbout} className="text-left flex-grow group">
          <div className="flex items-center space-x-3">
             <img 
                src="https://em-content.zobj.net/source/google/387/banana_1f34c.png" 
                alt="Banana Icon" 
                className="w-8 h-8 group-hover:scale-110 transition-transform"
            />
            <h1 className={`font-bold text-yellow-400 whitespace-nowrap text-lg lg:text-xl`}>
                {mainTitle}
                {version && <span className="text-xs font-normal align-middle text-gray-400 ml-1">{version}</span>}
            </h1>
          </div>
          <p className="text-sm text-gray-400 mt-1 group-hover:text-gray-300 transition-colors">{t.appSubtitle}</p>
        </button>
        <div className="flex flex-shrink-0 items-start space-x-1">
            <button onClick={onOpenSettings} className="p-2 rounded-md hover:bg-gray-700 transition-colors" aria-label={t.settingsTitle}>
                <SettingsIcon className="w-6 h-6 text-gray-300"/>
            </button>
             {isCompactView && (
                <button onClick={onClose} className="p-2 rounded-md hover:bg-gray-700 transition-colors" aria-label={t.closePanel}>
                    <XIcon className="w-6 h-6 text-gray-300"/>
                </button>
            )}
        </div>
      </header>
      
      <div className="flex-grow flex flex-col space-y-6 overflow-y-auto pr-2 -mr-2">
        <ImageUploader onImageUpload={onImageUpload} currentImage={processingImageUrl} />

        <div>
            <div className="border-b border-gray-700 mb-4">
                 <div className="relative">
                    <div 
                      ref={tabsContainerRef} 
                      onScroll={checkScroll}
                      className="flex overflow-x-auto horizontal-scrollbar"
                    >
                        <TabButton mode="retouch" label={t.retouchTab} />
                        <TabButton mode="color" label={t.colorTab} />
                        <TabButton mode="reimagine" label={t.reimagineTab} />
                        <TabButton mode="removeBg" label={t.removeBgTab} />
                        <TabButton mode="animate" label={t.animateTab} />
                    </div>
                     {scrollState.canScrollLeft && (
                        <>
                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-gray-800 to-transparent pointer-events-none z-10"></div>
                            <button
                                onClick={() => handleScroll(-150)}
                                className="absolute left-0 top-1/2 -translate-y-1/2 z-20 p-1 bg-gray-900/60 rounded-full hover:bg-gray-700/80 transition-colors"
                                aria-label="Scroll left"
                            >
                                <ChevronLeftIcon className="w-6 h-6 text-gray-200" />
                            </button>
                        </>
                    )}
                    {scrollState.canScrollRight && (
                        <>
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-gray-800 to-transparent pointer-events-none z-10"></div>
                            <button
                                onClick={() => handleScroll(150)}
                                className="absolute right-0 top-1/2 -translate-y-1/2 z-20 p-1 bg-gray-900/60 rounded-full hover:bg-gray-700/80 transition-colors"
                                aria-label="Scroll right"
                            >
                                <ChevronRightIcon className="w-6 h-6 text-gray-200" />
                            </button>
                        </>
                    )}
                </div>
            </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              {t.modelLabel || "Neural Network"}
            </label>
            {promptMode === 'animate' ? (
              <div className="grid grid-cols-2 gap-2">
                {VIDEO_MODELS.map(m => (
                  <button
                    key={m.id}
                    onClick={() => handleModelSelect(m.id, true)}
                    className={`flex items-center justify-center p-2 rounded-lg border-2 transition-all ${
                      selectedVideoModel === m.id 
                        ? 'border-yellow-400 bg-yellow-400/10 text-yellow-400' 
                        : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <span className="text-xs font-bold">{m.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {IMAGE_MODELS.map(m => {
                  const isBase = m.id === 'gemini-2.5-flash-image';
                  const isV2 = m.id === 'gemini-3.1-flash-image-preview';
                  const isPro = m.id === 'gemini-3-pro-image-preview';
                  
                  return (
                    <button
                      key={m.id}
                      onClick={() => handleModelSelect(m.id)}
                      className={`relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all group ${
                        selectedImageModel === m.id 
                          ? 'border-yellow-400 bg-yellow-400/20 shadow-[0_0_15px_rgba(250,204,21,0.3)]' 
                          : 'border-gray-700 bg-gray-900 hover:border-gray-500'
                      }`}
                    >
                      <div className="relative mb-1">
                        <img 
                          src="https://em-content.zobj.net/source/google/387/banana_1f34c.png" 
                          alt="Banana" 
                          className={`w-8 h-8 transition-transform ${selectedImageModel === m.id ? 'scale-110' : 'group-hover:scale-105'}`}
                        />
                        {isV2 && (
                          <div className="absolute -bottom-1 -right-1 bg-blue-600 text-white text-[10px] font-black w-4 h-4 flex items-center justify-center rounded-full border border-gray-900 shadow-sm">
                            2
                          </div>
                        )}
                        {isPro && (
                          <div className="absolute -bottom-1 -right-1 bg-purple-600 text-white text-[8px] font-black w-5 h-4 flex items-center justify-center rounded-sm border border-gray-900 shadow-sm uppercase">
                            Pro
                          </div>
                        )}
                      </div>
                      <span className={`text-[9px] font-bold uppercase tracking-tighter ${selectedImageModel === m.id ? 'text-yellow-400' : 'text-gray-500'}`}>
                        {isBase ? 'Base' : (isV2 ? 'V2' : 'Pro')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {(promptMode === 'animate' || selectedImageModel.includes('3.1') || selectedImageModel.includes('pro')) && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {language === 'ru' ? 'Разрешение' : 'Resolution'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {promptMode === 'animate' ? (
                  VIDEO_RESOLUTION_OPTIONS.map(res => (
                    <button
                      key={res.id}
                      onClick={() => setSelectedResolution(res.id)}
                      className={`p-2 text-xs font-bold rounded-lg border-2 transition-all ${
                        selectedResolution === res.id 
                          ? 'border-yellow-400 bg-yellow-400/10 text-yellow-400' 
                          : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600'
                      }`}
                    >
                      {res.name}
                    </button>
                  ))
                ) : (
                  ['512px', '1K', '2K', '4K']
                    .filter(res => !(selectedImageModel.includes('pro') && res === '512px'))
                    .map(res => (
                      <button
                        key={res}
                        onClick={() => setSelectedResolution(res)}
                        className={`p-2 text-xs font-bold rounded-lg border-2 transition-all ${
                          selectedResolution === res 
                            ? 'border-yellow-400 bg-yellow-400/10 text-yellow-400' 
                            : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600'
                        }`}
                      >
                        {res}
                      </button>
                    ))
                )}
              </div>
            </div>
          )}

          <label htmlFor="prompt-input" className="block text-sm font-medium text-gray-300 mb-2">
            {t.promptLabel}
          </label>
          <div className="relative">
            <textarea
              id="prompt-input"
              rows={4}
              className="w-full bg-gray-900 border border-gray-600 rounded-md p-2 pr-10 text-gray-100 focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t.promptPlaceholder}
            />
            <button 
              onClick={() => onAddCustomPrompt(prompt)} 
              disabled={!isPromptSavable}
              className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-yellow-400 bg-gray-800 rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
              title={t.saveCustomPromptTitle}
            >
                <SaveIcon className="h-5 w-5"/>
            </button>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-300 mb-2">{t.presetPromptsTitle}:</h3>
          <div className="grid grid-cols-1 gap-2">
            {currentPresets.map((p) => {
                const isBonusPreset = isExperimental(p.id);
                const selectedClass = 'bg-yellow-400 text-gray-900 font-semibold';
                const normalClass = isBonusPreset 
                  ? 'bg-sky-900/60 text-sky-200 hover:bg-sky-800/70' 
                  : 'bg-gray-700 text-gray-100 hover:bg-gray-600';

                return (
                  <div key={p.id} className="flex items-center space-x-1">
                    <button
                      onClick={() => setPrompt(p.prompt)}
                      className={`w-full flex-grow text-xs text-left p-2 rounded-l-md transition ${
                        prompt === p.prompt
                          ? selectedClass
                          : normalClass
                      }`}
                      title={p.prompt}
                    >
                      <div className="flex items-center space-x-2">
                        {isBonusPreset && <StarIcon className="h-3.5 w-3.5 text-sky-400 flex-shrink-0" />}
                        <span className="truncate">{t[p.id as keyof typeof t] || p.prompt}</span>
                      </div>
                    </button>
                    <button
                        onClick={() => setPrompt(current => current ? `${current}, ${p.prompt}` : p.prompt)}
                        className="bg-gray-600 p-2 rounded-r-md hover:bg-yellow-400 hover:text-gray-900 transition"
                        aria-label={`${t.appendPromptLabel}: ${t[p.id as keyof typeof t]}`}
                        title={`${t.appendPromptTitle}: ${t[p.id as keyof typeof t]}`}
                    >
                        <PlusIcon className="h-4 w-4"/>
                    </button>
                  </div>
                )
            })}
          </div>
        </div>

        <div>
            <h3 className="text-sm font-medium text-gray-300 mb-2">{t.customPromptsTitle}:</h3>
            <div className="space-y-2">
                {customPrompts.length === 0 && (
                    <p className="text-xs text-gray-400 text-center italic">{t.noCustomPrompts}</p>
                )}
                {customPrompts.map(p => (
                     <div key={p.id} className="flex items-center space-x-1">
                        <button
                          onClick={() => setPrompt(p.prompt)}
                          className={`flex-grow text-xs text-left p-2 rounded-l-md transition truncate ${
                              prompt === p.prompt
                              ? 'bg-yellow-400 text-gray-900 font-semibold'
                              : 'bg-gray-700 text-gray-100 hover:bg-gray-600'
                          }`}
                          title={p.prompt}
                        >
                          {p.prompt}
                        </button>
                        <button
                            onClick={() => setPrompt(current => current ? `${current}, ${p.prompt}` : p.prompt)}
                            className="bg-gray-600 p-2 hover:bg-yellow-400 hover:text-gray-900 transition"
                            aria-label={`${t.appendPromptLabel}: ${p.prompt}`}
                            title={`${t.appendPromptTitle}: ${p.prompt}`}
                        >
                            <PlusIcon className="h-4 w-4"/>
                        </button>
                        <button
                            onClick={() => onDeleteCustomPrompt(p.id)}
                            className="bg-gray-600 p-2 rounded-r-md hover:bg-red-500 transition"
                            aria-label={`${t.deletePromptLabel}: ${p.prompt}`}
                            title={`${t.deletePromptTitle}: ${p.prompt}`}
                        >
                            <TrashIcon className="h-4 w-4"/>
                        </button>
                    </div>
                ))}
            </div>
        </div>

      </div>
      
      <div className="space-y-3 pt-4 border-t border-gray-700 flex-shrink-0">
         <button
            onClick={onReset}
            disabled={isProcessingOriginal || !hasImage || isLoading}
            className="w-full flex items-center justify-center bg-gray-700 text-gray-300 font-bold py-2 px-4 rounded-lg shadow-sm hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
            <ResetIcon className="h-5 w-5 mr-2"/>
            {t.resetToOriginalBtn}
        </button>
        <button
          onClick={onProcess}
          disabled={!hasImage || isLoading || isEditing || isQuotaLimited}
          className="w-full flex items-center justify-center bg-yellow-400 text-gray-900 font-bold py-3 px-4 rounded-lg shadow-md hover:bg-yellow-300 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:text-gray-400 transition-all duration-300 ease-in-out transform hover:scale-105"
        >
          {getButtonIcon()}
          {getButtonText()}
        </button>
      </div>
    </div>
  );
};

export default LeftPanel;