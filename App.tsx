

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { ResultItem, ComparisonMode, PromptMode, CustomPrompt } from './types';
import { restorePhoto, animatePhoto, generateInpaintedImage } from './services/geminiService';
import { 
    getAllPrompts, addPrompt as addPromptToDB, deletePrompt as deletePromptFromDB,
    getHistory, saveHistory, clearHistory
} from './services/dbService';
import LeftPanel from './components/LeftPanel';
import CenterPanel from './components/CenterPanel';
import RightPanel from './components/RightPanel';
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
    VIDEO_MODELS
} from './constants';
import SettingsModal from './components/SettingsModal';
import UpscalingModal from './components/UpscalingModal';
import ZippingModal from './components/ZippingModal';
import { ChevronRightIcon } from './components/icons/ChevronRightIcon';
import { ChevronLeftIcon } from './components/icons/ChevronLeftIcon';
import PluginsModal from './components/PluginsModal';

declare var JSZip: any;

interface ImageState {
  dataUrl: string;
  mimeType: string;
}

const COOLDOWN_SECONDS = 60;
const TABLET_BREAKPOINT = 1024;

const getImageDimensions = (dataUrl: string): Promise<{ width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.onerror = (err) => {
          console.error("Failed to load image for dimension check", err);
          reject(new Error("Failed to get image dimensions."));
      }
      img.src = dataUrl;
    });
};

const dataURLtoBlob = (dataurl: string) => {
    const arr = dataurl.split(',');
    if (arr.length < 2) return null;
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch) return null;
    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], {type:mime});
}

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<ImageState | null>(null);
  const [processingImage, setProcessingImage] = useState<ImageState | null>(null);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [selectedResult, setSelectedResult] = useState<ResultItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUpscaling, setIsUpscaling] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [prompt, setPrompt] = useState<string>(PRESET_PROMPTS[0].prompt);
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('slider');
  const [error, setError] = useState<string | null>(null);
  const [promptMode, setPromptMode] = useState<PromptMode>('retouch');
  const [customPrompts, setCustomPrompts] = useState<{ [key in PromptMode]: CustomPrompt[] }>({ retouch: [], reimagine: [], animate: [], color: [], removeBg: [] });
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [beforeImageDimensions, setBeforeImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [afterImageDimensions, setAfterImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isFilling, setIsFilling] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  // FIX: Changed state type to match 'TabId' in SettingsModal ('settings' | 'about' | 'help')
  const [initialSettingsTab, setInitialSettingsTab] = useState<'settings' | 'about' | 'help'>('settings');
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [quotaCooldownEnd, setQuotaCooldownEnd] = useState<number | null>(null);
  const [timeNow, setTimeNow] = useState(() => Date.now());
  const [showExperimentalPresets, setShowExperimentalPresets] = useState<boolean>(false);
  const [selectedImageModel, setSelectedImageModel] = useState<string>(IMAGE_MODELS[0].id);
  const [selectedVideoModel, setSelectedVideoModel] = useState<string>(VIDEO_MODELS[0].id);
  const [selectedResolution, setSelectedResolution] = useState<string>("1K");

  const [isCompactView, setIsCompactView] = useState(window.innerWidth < TABLET_BREAKPOINT);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(!isCompactView);

  const isInitialLoad = useRef(true);
  const resultsRef = useRef(results);
  resultsRef.current = results;
  
  useEffect(() => {
    const handleResize = () => {
        const compact = window.innerWidth < TABLET_BREAKPOINT;
        setIsCompactView(compact);
        if (!compact) { // On desktop, always open
            setIsLeftPanelOpen(true);
            setIsRightPanelOpen(true);
        } else { // On compact view (mobile/tablet) switch
             if(isLeftPanelOpen && isRightPanelOpen) {
                setIsRightPanelOpen(false);
             }
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); // initial check
    return () => window.removeEventListener('resize', handleResize);
  }, [isLeftPanelOpen, isRightPanelOpen]);
  
  useEffect(() => {
    if (isCompactView) {
        setIsLeftPanelOpen(true);
        setIsRightPanelOpen(false);
    }
  }, []); // Run once on initial load

  useEffect(() => {
    return () => {
      // Cleanup object URLs on component unmount (e.g., page close)
      resultsRef.current.forEach(result => {
        if (result.itemType === 'video' && result.videoUrl && result.videoUrl.startsWith('blob:')) {
          URL.revokeObjectURL(result.videoUrl);
        }
      });
    };
  }, []); // Empty dependency array, runs only on mount/unmount.

  useEffect(() => {
    const loadData = async () => {
        // Load custom prompts from IndexedDB
        try {
            const promptsFromDB = await getAllPrompts();
            const groupedPrompts = {
                retouch: [] as CustomPrompt[],
                reimagine: [] as CustomPrompt[],
                animate: [] as CustomPrompt[],
                color: [] as CustomPrompt[],
                removeBg: [] as CustomPrompt[],
            };
            promptsFromDB.forEach(p => {
                if (groupedPrompts[p.mode]) {
                    groupedPrompts[p.mode].push(p);
                }
            });
            setCustomPrompts(groupedPrompts);
        } catch (err) {
            console.error("Failed to load custom prompts from DB", err);
            setError("Could not load saved prompts. The database might be unavailable.");
        }

        // Load history from IndexedDB
        try {
            const historyFromDB = await getHistory();
            if (historyFromDB.length > 0) {
                 const processedHistory = historyFromDB.map(item => {
                    if (item.itemType === 'video' && item.videoBlob) {
                        return { ...item, videoUrl: URL.createObjectURL(item.videoBlob) };
                    }
                    return item;
                });

                setResults(processedHistory);
                const latestResult = processedHistory[0];
                const originalResult = processedHistory.find(r => r.prompt === "Original Image") || latestResult;
                
                const originalState = { dataUrl: originalResult.imageUrl, mimeType: originalResult.mimeType };
                setOriginalImage(originalState);

                const processingState = { dataUrl: latestResult.imageUrl, mimeType: latestResult.mimeType };
                setProcessingImage(processingState);
                
                await updateAndSelectResult(latestResult, originalState.dataUrl);
            }
        } catch (err) {
            console.error("Failed to load history from DB", err);
            setError("Could not load saved history. The database might be unavailable.");
        }

        // Load other settings from localStorage
        try {
            const savedExperimentalFlag = localStorage.getItem('showExperimentalPresets');
            if (savedExperimentalFlag) {
                setShowExperimentalPresets(JSON.parse(savedExperimentalFlag));
            }
        } catch (e) {
            console.error("Failed to load settings from localStorage", e);
        }

        isInitialLoad.current = false;
    };
    loadData();
  }, []); // Empty dependency array ensures this runs only once on mount.

  // Save history to DB whenever it changes, except on initial load.
  useEffect(() => {
    if (!isInitialLoad.current) {
        saveHistory(results);
    }
  }, [results]);
  
  useEffect(() => {
    let timer: number | undefined;
    if (quotaCooldownEnd && timeNow < quotaCooldownEnd) {
      timer = setInterval(() => setTimeNow(Date.now()), 1000) as unknown as number;
    } else if (quotaCooldownEnd && timeNow >= quotaCooldownEnd) {
      setQuotaCooldownEnd(null);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [quotaCooldownEnd, timeNow]);

  const handleSetShowExperimentalPresets = (value: boolean) => {
    setShowExperimentalPresets(value);
    try {
      localStorage.setItem('showExperimentalPresets', JSON.stringify(value));
    } catch (e) {
      console.error("Failed to save experimental presets setting to localStorage", e);
    }
  }

  const handleOpenAbout = () => {
    setInitialSettingsTab('about');
    setIsSettingsOpen(true);
  }

  const updateAndSelectResult = useCallback(async (result: ResultItem | null, originalImageUrl?: string | null) => {
      setSelectedResult(result);
      setError(null); // Clear any existing error when a new result is selected or viewed
      
      if (result?.itemType === 'video') {
        setComparisonMode('single');
      }

      if (!result) {
          setBeforeImageDimensions(null);
          setAfterImageDimensions(null);
          setImageDimensions(null);
          return;
      }
      
      const beforeUrl = result.sourceImageUrl ?? originalImageUrl ?? originalImage?.dataUrl ?? null;
      const afterUrl = result.imageUrl;

      try {
          const beforeDims = beforeUrl ? await getImageDimensions(beforeUrl) : null;
          // For video, 'after' is a thumbnail, not the video itself. Use its dimensions.
          const afterDims = afterUrl ? await getImageDimensions(afterUrl) : null;
          setBeforeImageDimensions(beforeDims);
          setAfterImageDimensions(afterDims);
          setImageDimensions(afterDims ?? beforeDims);
      } catch (e) {
          setError("Could not load image properties.");
          setBeforeImageDimensions(null);
          setAfterImageDimensions(null);
          setImageDimensions(null);
      }
  }, [originalImage?.dataUrl]);

  const addCustomPrompt = async (newPromptText: string) => {
    const trimmedPrompt = newPromptText.trim();
    if (!trimmedPrompt) return;

    const newCustomPrompt: CustomPrompt = {
      id: `custom-${Date.now()}`,
      prompt: trimmedPrompt,
      mode: promptMode,
    };

    try {
      await addPromptToDB(newCustomPrompt);
      setCustomPrompts(prev => ({
        ...prev,
        [promptMode]: [...prev[promptMode], newCustomPrompt],
      }));
    } catch (err) {
      console.error("Failed to save custom prompt to DB", err);
      setError("Could not save your custom prompt. The database might be unavailable.");
    }
  };

  const deleteCustomPrompt = async (promptIdToDelete: string) => {
    try {
      await deletePromptFromDB(promptIdToDelete);
      setCustomPrompts(prev => {
        const updatedPromptsForMode = prev[promptMode].filter(p => p.id !== promptIdToDelete);
        return {
          ...prev,
          [promptMode]: updatedPromptsForMode,
        };
      });
    } catch (err) {
      console.error("Failed to delete custom prompt from DB", err);
      setError("Could not delete your custom prompt. The database might be unavailable.");
    }
  };
  
  const handleClearAll = useCallback(async () => {
    // Revoke object URLs before clearing state to prevent memory leaks
    setResults(currentResults => {
        currentResults.forEach(result => {
            if (result.itemType === 'video' && result.videoUrl && result.videoUrl.startsWith('blob:')) {
                URL.revokeObjectURL(result.videoUrl);
            }
        });
        return []; // Return a new empty array to update the state
    });
    
    await clearHistory();

    setOriginalImage(null);
    setProcessingImage(null);
    setSelectedResult(null);
    setError(null);
    setPrompt(PRESET_PROMPTS[0].prompt);
    setImageDimensions(null);
    setBeforeImageDimensions(null);
    setAfterImageDimensions(null);
    setPromptMode('retouch');
    setComparisonMode('slider');
    setQuotaCooldownEnd(null);
  }, []);

  const handleImageUpload = useCallback(async (imageDataUrl: string, mimeType: string) => {
    await handleClearAll();
    const imageState = { dataUrl: imageDataUrl, mimeType };
    setOriginalImage(imageState);
    setProcessingImage(imageState);
    
    const originalResult: ResultItem = {
        id: `original-${Date.now()}`,
        imageUrl: imageDataUrl,
        mimeType: mimeType,
        prompt: "Original Image",
        sourceImageUrl: imageDataUrl,
        itemType: 'image',
        timestamp: Date.now(),
    };
    setResults([originalResult]);
    await updateAndSelectResult(originalResult);
    if (isCompactView) {
      setIsLeftPanelOpen(true);
      setIsRightPanelOpen(false);
    }
  }, [handleClearAll, isCompactView, updateAndSelectResult]);

  const handleRestore = useCallback(async () => {
    if (!processingImage || isLoading || (quotaCooldownEnd && Date.now() < quotaCooldownEnd)) return;

    if (isCompactView) {
        setIsLeftPanelOpen(false);
    }
    setIsLoading(true);
    setError(null);
    try {
      const base64Data = processingImage.dataUrl.split(',')[1];
      const result = await restorePhoto(base64Data, processingImage.mimeType, prompt, selectedImageModel, selectedResolution);

      if (result) {
        const newResult: ResultItem = {
          id: `res-${Date.now()}`,
          imageUrl: result.imageUrl,
          mimeType: result.mimeType,
          prompt: prompt,
          sourceImageUrl: processingImage.dataUrl,
          itemType: 'image',
          modelId: selectedImageModel,
          resolution: selectedResolution,
          timestamp: Date.now(),
        };
        
        setResults(prev => {
            const updatedResults = [newResult, ...prev];
            return updatedResults.length > 30 ? updatedResults.slice(0, 30) : updatedResults;
        });
        setProcessingImage({ dataUrl: newResult.imageUrl, mimeType: newResult.mimeType });

        if (comparisonMode === 'single') {
            setComparisonMode('slider');
        }
        
        await updateAndSelectResult(newResult);
        if (isCompactView) {
            setIsRightPanelOpen(true);
        }
      } else {
        throw new Error('The model did not return an image. Please try a different prompt.');
      }
    } catch (err) {
      // Fix: Safely handle errors of unknown type.
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage.replace('QUOTA_EXCEEDED: ', ''));
      console.error(err);
      if (errorMessage.startsWith('QUOTA_EXCEEDED:')) {
        setQuotaCooldownEnd(Date.now() + COOLDOWN_SECONDS * 1000);
      }
    } finally {
      setIsLoading(false);
    }
  }, [processingImage, prompt, isLoading, updateAndSelectResult, comparisonMode, quotaCooldownEnd, isCompactView, selectedImageModel, selectedResolution]);

  const handleAnimate = useCallback(async () => {
    if (!processingImage || isLoading || (quotaCooldownEnd && Date.now() < quotaCooldownEnd)) return;

    if(isCompactView) {
        setIsLeftPanelOpen(false);
    }
    setIsLoading(true);
    setError(null);
    try {
        const base64Data = processingImage.dataUrl.split(',')[1];
        const videoBlob = await animatePhoto(base64Data, processingImage.mimeType, prompt, selectedVideoModel, selectedResolution);

        if (videoBlob) {
            const newResult: ResultItem = {
                id: `anim-${Date.now()}`,
                imageUrl: processingImage.dataUrl,
                videoUrl: URL.createObjectURL(videoBlob),
                videoBlob: videoBlob,
                mimeType: 'video/mp4',
                prompt: prompt,
                sourceImageUrl: processingImage.dataUrl,
                itemType: 'video',
                modelId: selectedVideoModel,
                resolution: selectedResolution,
                timestamp: Date.now(),
            };
            
            setResults(prev => [newResult, ...prev].slice(0, 30));
            setComparisonMode('single');
            await updateAndSelectResult(newResult);
            if (isCompactView) {
                setIsRightPanelOpen(true);
            }

        } else {
            throw new Error('The model did not return a video. Please try a different prompt.');
        }
    } catch (err) {
      // Fix: Safely handle errors of unknown type.
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage.replace('QUOTA_EXCEEDED: ', ''));
      console.error(err);
      if (errorMessage.startsWith('QUOTA_EXCEEDED:')) {
          setQuotaCooldownEnd(Date.now() + COOLDOWN_SECONDS * 1000);
      }
    } finally {
        setIsLoading(false);
    }
  }, [processingImage, prompt, isLoading, updateAndSelectResult, quotaCooldownEnd, isCompactView, selectedVideoModel, selectedResolution]);
  
  const handleGenerateFill = useCallback(async (maskDataUrl: string, fillPrompt: string) => {
    if (!processingImage || isLoading || (quotaCooldownEnd && Date.now() < quotaCooldownEnd)) return;
    
    if (isCompactView) {
        setIsLeftPanelOpen(false);
    }
    setIsLoading(true);
    setError(null);
    try {
        const base64Data = processingImage.dataUrl.split(',')[1];
        const result = await generateInpaintedImage(base64Data, processingImage.mimeType, maskDataUrl, fillPrompt, selectedImageModel, selectedResolution);

        if (result) {
            const newResult: ResultItem = {
              id: `fill-${Date.now()}`,
              imageUrl: result.imageUrl,
              mimeType: result.mimeType,
              prompt: `Magic Fill: ${fillPrompt}`,
              sourceImageUrl: processingImage.dataUrl,
              itemType: 'image',
              modelId: selectedImageModel,
              resolution: selectedResolution,
              timestamp: Date.now(),
            };

            setResults(prev => [newResult, ...prev].slice(0, 30));
            setProcessingImage({ dataUrl: newResult.imageUrl, mimeType: newResult.mimeType });

            if (comparisonMode === 'single') {
                setComparisonMode('slider');
            }
            
            await updateAndSelectResult(newResult);
            if (isCompactView) {
                setIsRightPanelOpen(true);
            }
        } else {
            throw new Error('The model did not return an image for the fill operation.');
        }

    } catch (err) {
      // Fix: Safely handle errors of unknown type.
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage.replace('QUOTA_EXCEEDED: ', ''));
      console.error(err);
      if (errorMessage.startsWith('QUOTA_EXCEEDED:')) {
          setQuotaCooldownEnd(Date.now() + COOLDOWN_SECONDS * 1000);
      }
    } finally {
        setIsLoading(false);
        setIsFilling(false);
    }
  }, [processingImage, isLoading, quotaCooldownEnd, comparisonMode, isCompactView, updateAndSelectResult, selectedImageModel, selectedResolution]);

  const handleUseResultAsSource = async (result: ResultItem) => {
    setProcessingImage({ dataUrl: result.imageUrl, mimeType: result.mimeType });
    setPromptMode('reimagine'); 
    await updateAndSelectResult(result);
  };
  
  const handleResetToOriginal = async () => {
    if (originalImage) {
      setProcessingImage(originalImage);
      const originalResultItem = results.find(r => r.prompt === "Original Image");
      if (originalResultItem) {
          await updateAndSelectResult(originalResultItem);
      }
    }
  };
  
  const handleSelectResultForView = async (result: ResultItem) => {
    if (result.itemType === 'video' || result.prompt === 'Image Edited' || result.prompt.startsWith('Magic Fill:')) {
        setComparisonMode('single');
    } else if (comparisonMode === 'single') {
        setComparisonMode('slider');
    }
    await updateAndSelectResult(result);
  }

  const handleImageEdited = async (editedDataUrl: string, mimeType: string) => {
    const newResult: ResultItem = {
      id: `edit-${Date.now()}`,
      imageUrl: editedDataUrl,
      mimeType: mimeType,
      prompt: "Image Edited",
      sourceImageUrl: processingImage?.dataUrl,
      itemType: 'image',
      timestamp: Date.now(),
    };
    
    setResults(prev => [newResult, ...prev]);
    setProcessingImage({ dataUrl: newResult.imageUrl, mimeType: newResult.mimeType });
    setComparisonMode('single');
    await updateAndSelectResult(newResult);
  };

  const downloadImage = (imageUrl: string, id: string, suffix = '') => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `nano-banana-${id}${suffix}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const downloadVideo = (videoUrl: string, id: string) => {
    const link = document.createElement('a');
    link.href = videoUrl;
    link.target = "_blank"; // Open in new tab to let browser handle display/download
    link.download = `nano-banana-video-${id}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const upscaleAndDownload = (result: ResultItem) => {
    setIsUpscaling(true);
    
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            setIsUpscaling(false);
            setError("Could not create canvas context for upscaling.");
            return;
        }

        canvas.width = img.naturalWidth * 2;
        canvas.height = img.naturalHeight * 2;
        
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.filter = 'contrast(105%) saturate(105%) brightness(102%)';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';

        const upscaledDataUrl = canvas.toDataURL(result.mimeType, 1.0);
        downloadImage(upscaledDataUrl, result.id, '-2x');
        setIsUpscaling(false);
    };
    img.onerror = () => {
        setIsUpscaling(false);
        setError("Failed to load image for upscaling.");
    }
    img.src = result.imageUrl;
  };
  
  const handleDownloadAll = async () => {
    if (results.length <= 1) return;
    if (typeof JSZip === 'undefined') {
        setError("Could not find zipping library. Please refresh the page.");
        return;
    }
    setIsZipping(true);
    setError(null);
    try {
        const zip = new JSZip();
        
        const resultsToZip = results.filter(r => r.prompt !== "Original Image");

        const promises = resultsToZip.map(async (result, index) => {
            let blob;
            let extension;
            if (result.itemType === 'video' && result.videoBlob) {
                blob = result.videoBlob;
                extension = 'mp4';
            } else {
                blob = dataURLtoBlob(result.imageUrl);
                extension = result.mimeType.split('/')[1] || 'png';
            }

            if (blob) {
                const safePrompt = result.prompt.replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 30);
                const filename = `result_${String(index + 1).padStart(2, '0')}_${safePrompt}.${extension}`;
                zip.file(filename, blob);
            }
        });
        await Promise.all(promises);

        const content = await zip.generateAsync({ type: "blob" });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = `nano_banana_studio_results_${Date.now()}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

    } catch (err) {
      // Fix: Safely handle errors of unknown type.
      const message = err instanceof Error ? err.message : String(err);
      setError("Failed to create zip file: " + message);
      console.error("Error creating zip file:", err);
    } finally {
        setIsZipping(false);
    }
  };

  const cooldownRemaining = quotaCooldownEnd ? Math.max(0, Math.ceil((quotaCooldownEnd - timeNow) / 1000)) : 0;
  const isQuotaLimited = cooldownRemaining > 0;
  
  const allPresetPromptsFullText = useMemo(() => [
    ...PRESET_PROMPTS, ...EXPERIMENTAL_PRESET_PROMPTS,
    ...COLOR_PRESET_PROMPTS, ...EXPERIMENTAL_COLOR_PRESET_PROMPTS,
    ...REIMAGINE_PRESET_PROMPTS, ...EXPERIMENTAL_REIMAGINE_PRESET_PROMPTS,
    ...ANIMATE_PRESET_PROMPTS, ...EXPERIMENTAL_ANIMATE_PRESET_PROMPTS,
    ...REMOVE_BG_PRESET_PROMPTS, ...EXPERIMENTAL_REMOVE_BG_PRESET_PROMPTS
  ].map(p => p.prompt), [showExperimentalPresets]);

  const allCustomPromptsFullText = useMemo(() => Object.values(customPrompts).flat().map((p: any) => p.prompt), [customPrompts]);
  const isPromptSavable = prompt.trim() && !allPresetPromptsFullText.includes(prompt.trim()) && !allCustomPromptsFullText.includes(prompt.trim());

  const toggleLeftPanel = () => {
    setIsLeftPanelOpen(prev => {
        const newOpenState = !prev;
        if (isCompactView && newOpenState) {
            setIsRightPanelOpen(false);
        }
        return newOpenState;
    });
  };
  
  const toggleRightPanel = () => {
    setIsRightPanelOpen(prev => {
        const newOpenState = !prev;
        if (isCompactView && newOpenState) {
            setIsLeftPanelOpen(false);
        }
        return newOpenState;
    });
  };

  const handleSetIsEditing = (editing: boolean) => {
    if (isCompactView && editing) {
      setIsLeftPanelOpen(false);
      setIsRightPanelOpen(false);
    }
    setIsEditing(editing);
  };
  
  const handleSetIsFilling = (filling: boolean) => {
    if (isCompactView && filling) {
      setIsLeftPanelOpen(false);
      setIsRightPanelOpen(false);
    }
    setIsFilling(filling);
  };

  return (
    <div className="relative flex h-screen w-screen bg-gray-900 text-gray-100 font-sans overflow-hidden">
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        showExperimentalPresets={showExperimentalPresets}
        setShowExperimentalPresets={handleSetShowExperimentalPresets}
        initialTab={initialSettingsTab}
      />
      <PluginsModal isOpen={isPluginsModalOpen} onClose={() => setIsPluginsModalOpen(false)} />
      <UpscalingModal isOpen={isUpscaling} />
      <ZippingModal isOpen={isZipping} />
      
      {isCompactView && !isLeftPanelOpen && (
          <button 
              onClick={toggleLeftPanel}
              className="fixed top-1/2 -translate-y-1/2 left-0 z-40 p-2 bg-gray-800/80 rounded-r-lg transition-transform"
              aria-label="Toggle Left Panel"
          >
              <ChevronRightIcon className="w-6 h-6"/>
          </button>
      )}
      {isCompactView && !isRightPanelOpen && (
          <button 
              onClick={toggleRightPanel}
              className="fixed top-1/2 -translate-y-1/2 right-0 z-40 p-2 bg-gray-800/80 rounded-l-lg transition-transform"
              aria-label="Toggle Right Panel"
          >
              <ChevronLeftIcon className="w-6 h-6" />
          </button>
      )}
      
      {isCompactView && (isLeftPanelOpen || isRightPanelOpen) && (
        <div
            onClick={isLeftPanelOpen ? toggleLeftPanel : toggleRightPanel}
            className="fixed inset-0 bg-black/50 z-20 md:hidden"
            aria-label="Close panel"
        />
      )}


      <div className={`
          absolute lg:relative top-0 left-0 h-full z-30
          transition-transform duration-300 ease-in-out
          w-full max-w-sm
          ${isLeftPanelOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${!isCompactView ? 'flex-shrink-0' : ''}
      `}>
          <LeftPanel
            onImageUpload={handleImageUpload}
            processingImageUrl={processingImage?.dataUrl}
            prompt={prompt}
            setPrompt={setPrompt}
            onProcess={promptMode === 'animate' ? handleAnimate : handleRestore}
            isLoading={isLoading}
            hasImage={!!originalImage}
            onReset={handleResetToOriginal}
            isProcessingOriginal={originalImage?.dataUrl === processingImage?.dataUrl}
            customPrompts={customPrompts[promptMode]}
            onAddCustomPrompt={addCustomPrompt}
            onDeleteCustomPrompt={deleteCustomPrompt}
            promptMode={promptMode}
            setPromptMode={setPromptMode}
            isEditing={isEditing || isFilling}
            onOpenSettings={() => { setInitialSettingsTab('settings'); setIsSettingsOpen(true); }}
            onOpenAbout={handleOpenAbout}
            isQuotaLimited={isQuotaLimited}
            quotaCooldownRemaining={cooldownRemaining}
            isCompactView={isCompactView}
            onClose={toggleLeftPanel}
            showExperimentalPresets={showExperimentalPresets}
            isPromptSavable={isPromptSavable}
            selectedImageModel={selectedImageModel}
            setSelectedImageModel={setSelectedImageModel}
            selectedVideoModel={selectedVideoModel}
            setSelectedVideoModel={setSelectedVideoModel}
            selectedResolution={selectedResolution}
            setSelectedResolution={setSelectedResolution}
          />
      </div>

      <CenterPanel
        beforeImage={selectedResult?.prompt === 'Original Image' || selectedResult?.itemType === 'video' ? null : (selectedResult?.sourceImageUrl ?? originalImage?.dataUrl ?? null)}
        afterImage={selectedResult?.imageUrl ?? null}
        mimeType={selectedResult?.mimeType ?? originalImage?.mimeType ?? 'image/png'}
        comparisonMode={comparisonMode}
        setComparisonMode={setComparisonMode}
        isLoading={isLoading}
        error={error}
        hasImage={!!originalImage}
        imageDimensions={imageDimensions}
        beforeImageDimensions={beforeImageDimensions}
        afterImageDimensions={afterImageDimensions}
        onImageEdited={handleImageEdited}
        isEditing={isEditing}
        setIsEditing={handleSetIsEditing}
        isFilling={isFilling}
        setIsFilling={handleSetIsFilling}
        onGenerateFill={handleGenerateFill}
        selectedResult={selectedResult}
        promptMode={promptMode}
        onImageUpload={handleImageUpload}
        onOpenPlugins={() => setIsPluginsModalOpen(true)}
      />
      
       <div className={`
          absolute lg:relative top-0 right-0 h-full z-30
          transition-transform duration-300 ease-in-out
          w-full max-w-xs
          ${isRightPanelOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
          ${!isCompactView ? 'flex-shrink-0' : ''}
      `}>
          <RightPanel
            results={results}
            selectedResultId={selectedResult?.id ?? null}
            onSelectResult={handleSelectResultForView}
            onUseAsSource={handleUseResultAsSource}
            onDownloadResult={(result) => result.itemType === 'video' && result.videoUrl ? downloadVideo(result.videoUrl, result.id) : downloadImage(result.imageUrl, result.id)}
            onUpscaleAndDownload={upscaleAndDownload}
            onClearAll={handleClearAll}
            isLoading={isLoading}
            onDownloadAll={handleDownloadAll}
            isZipping={isZipping}
            isCompactView={isCompactView}
            onClose={toggleRightPanel}
          />
      </div>

    </div>
  );
};

export default App;