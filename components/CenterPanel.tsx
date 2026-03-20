

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ComparisonMode, Pan, PromptMode, ResultItem } from '../types';
import ComparisonSlider from './ComparisonSlider';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { ImageIcon } from './icons/ImageIcon';
import { useTranslations } from '../hooks/useTranslations';
import { RotateLeft90Icon } from './icons/RotateLeft90Icon';
import { RotateRight90Icon } from './icons/RotateRight90Icon';
import { FlipIcon } from './icons/FlipIcon';
import { CropIcon } from './icons/CropIcon';
import { CheckIcon } from './icons/CheckIcon';
import { XIcon } from './icons/XIcon';
import { PlusIconCircle } from './icons/PlusIconCircle';
import { MinusIconCircle } from './icons/MinusIconCircle';
import { ResetIcon } from './icons/ResetIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { MagicWandIcon } from './icons/MagicWandIcon';
import { GripVerticalIcon } from './icons/GripVerticalIcon';
import FillToolbar from './FillToolbar';
import MaskCanvas from './MaskCanvas';

interface CenterPanelProps {
  beforeImage: string | null;
  afterImage: string | null;
  mimeType: string;
  comparisonMode: ComparisonMode;
  setComparisonMode: (mode: ComparisonMode) => void;
  isLoading: boolean;
  error: string | null;
  hasImage: boolean;
  imageDimensions: { width: number; height: number } | null;
  beforeImageDimensions: { width: number; height: number } | null;
  afterImageDimensions: { width: number; height: number } | null;
  onImageEdited: (editedDataUrl: string, mimeType: string) => void;
  isEditing: boolean;
  setIsEditing: (isEditing: boolean) => void;
  isFilling: boolean;
  setIsFilling: (isFilling: boolean) => void;
  onGenerateFill: (maskDataUrl: string, prompt: string) => void;
  selectedResult: ResultItem | null;
  promptMode: PromptMode;
  onImageUpload: (imageDataUrl: string, mimeType: string) => void;
  onOpenPlugins: () => void;
}

interface CropBox {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
}

const ZoomControl: React.FC<{
    zoom: number;
    fitAll: () => void;
    fitToHeight: () => void;
    setZoomAndCenter: (zoom: number) => void;
    disabled: boolean;
}> = ({ zoom, fitAll, fitToHeight, setZoomAndCenter, disabled }) => {
    const t = useTranslations();
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    const zoomOptions = [
        { label: t.fitHBtn, action: fitToHeight },
        { label: t.fitBtn, action: fitAll },
        { label: '50%', action: () => setZoomAndCenter(0.5) },
        { label: '100%', action: () => setZoomAndCenter(1) },
        { label: '200%', action: () => setZoomAndCenter(2) },
    ];

    return (
        <div ref={wrapperRef} className="relative">
            <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setIsOpen(!isOpen)}
                disabled={disabled}
                className="px-3 py-1 text-sm rounded-md bg-gray-700 text-gray-300 hover:bg-gray-600 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed flex items-center"
            >
                {t.zoomLabel}: {(zoom * 100).toFixed(0)}%
                <ChevronDownIcon className={`w-4 h-4 ml-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 bg-gray-800 border border-gray-700 rounded-md shadow-lg z-20">
                    <ul className="py-1">
                        {zoomOptions.map((opt) => (
                            <li key={opt.label}>
                                <button
                                    onClick={() => {
                                        opt.action();
                                        setIsOpen(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors"
                                >
                                    {opt.label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const ViewModeControl: React.FC<{
    comparisonMode: ComparisonMode;
    setComparisonMode: (mode: ComparisonMode) => void;
    disabled: boolean;
}> = ({ comparisonMode, setComparisonMode, disabled }) => {
    const t = useTranslations();
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    const modes = [
        { id: 'slider', label: t.sliderBtn },
        { id: 'side', label: t.sideBySideBtn },
        { id: 'overlay', label: t.overlayBtn }
    ];

    const selectedModeLabel = modes.find(m => m.id === comparisonMode)?.label || t.sliderBtn;

    return (
        <div ref={wrapperRef} className="relative">
            <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setIsOpen(!isOpen)}
                disabled={disabled}
                className="px-3 py-1 text-sm rounded-md bg-gray-700 text-gray-300 hover:bg-gray-600 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed flex items-center"
            >
                <span className='mr-1'>{t.viewLabel}:</span> {selectedModeLabel}
                <ChevronDownIcon className={`w-4 h-4 ml-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 bg-gray-800 border border-gray-700 rounded-md shadow-lg z-20">
                    <ul className="py-1">
                        {modes.map((mode) => (
                            <li key={mode.id}>
                                <button
                                    onClick={() => {
                                        setComparisonMode(mode.id as ComparisonMode);
                                        setIsOpen(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors"
                                >
                                    {mode.label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const CenterPanel: React.FC<CenterPanelProps> = ({
  beforeImage,
  afterImage,
  mimeType,
  comparisonMode,
  setComparisonMode,
  isLoading,
  error,
  hasImage,
  imageDimensions,
  beforeImageDimensions,
  afterImageDimensions,
  onImageEdited,
  isEditing,
  setIsEditing,
  isFilling,
  setIsFilling,
  onGenerateFill,
  selectedResult,
  promptMode,
  onImageUpload,
  onOpenPlugins
}) => {
  const t = useTranslations();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState<Pan>({ x: 0, y: 0 });
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  // Toolbar positions
  const [fillToolbarPos, setFillToolbarPos] = useState({ x: 0, y: 0 });
  const [editToolbarPos, setEditToolbarPos] = useState({ x: 0, y: 0 });
  const [isDraggingFillToolbar, setIsDraggingFillToolbar] = useState(false);
  const [isDraggingEditToolbar, setIsDraggingEditToolbar] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const initialToolbarPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isSpacePressed) {
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isSpacePressed]);

  const handleToolbarDragStart = (e: React.MouseEvent, type: 'fill' | 'edit') => {
    e.preventDefault();
    e.stopPropagation();
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    if (type === 'fill') {
      setIsDraggingFillToolbar(true);
      initialToolbarPos.current = fillToolbarPos;
    } else {
      setIsDraggingEditToolbar(true);
      initialToolbarPos.current = editToolbarPos;
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingFillToolbar || isDraggingEditToolbar) {
        const dx = e.clientX - dragStartPos.current.x;
        const dy = e.clientY - dragStartPos.current.y;
        const newPos = {
          x: initialToolbarPos.current.x + dx,
          y: initialToolbarPos.current.y + dy,
        };
        if (isDraggingFillToolbar) setFillToolbarPos(newPos);
        else setEditToolbarPos(newPos);
      }
    };

    const handleMouseUp = () => {
      setIsDraggingFillToolbar(false);
      setIsDraggingEditToolbar(false);
    };

    if (isDraggingFillToolbar || isDraggingEditToolbar) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingFillToolbar, isDraggingEditToolbar]);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const maskCanvasRef = useRef<{ getMaskDataURL: () => string; clear: () => void; undo: () => void; redo: () => void; }>(null);
  const prevIsEditing = useRef(isEditing);

  const [rotation, setRotation] = useState(0);
  const [scaleX, setScaleX] = useState(1);
  const [straightenAngle, setStraightenAngle] = useState(0);
  const [editZoom, setEditZoom] = useState(1);
  const [editPan, setEditPan] = useState<Pan>({ x: 0, y: 0 });
  const [isCropping, setIsCropping] = useState(false);
  const [isDrawingCrop, setIsDrawingCrop] = useState(false);
  const [cropBox, setCropBox] = useState<CropBox | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const [fillPrompt, setFillPrompt] = useState('');
  const [brushSize, setBrushSize] = useState(40);
  const [maskCanvasCmd, setMaskCanvasCmd] = useState<'undo' | 'redo' | 'clear' | null>(null);

  useEffect(() => {
    if (comparisonMode === 'overlay') {
      setOverlayOpacity(0.5);
    }
  }, [comparisonMode]);

  const handleFile = useCallback((file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        onImageUpload(result, file.type);
      };
      reader.readAsDataURL(file);
    } else {
        alert(t.invalidFileError);
    }
  }, [onImageUpload, t]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!hasImage) {
        setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (!hasImage && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const fitAll = useCallback(() => {
    const masterDimensions = afterImageDimensions || beforeImageDimensions || imageDimensions;
    if (!masterDimensions || !containerRef.current) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
    }
    
    const containerWidth = containerRef.current.clientWidth;
    const containerHeight = containerRef.current.clientHeight;
    
    if (containerWidth <= 0 || containerHeight <= 0) return;

    let { width: imgWidth, height: imgHeight } = masterDimensions;
    
    if (comparisonMode === 'side' && beforeImage && afterImage && !isEditing && !isFilling) {
        imgWidth *= 2;
    }

    const scaleX = containerWidth / imgWidth;
    const scaleY = containerHeight / imgHeight;
    
    const newZoom = Math.min(scaleX, scaleY) * 0.95;

    setZoom(newZoom > 0 ? newZoom : 1);
    setPan({ x: 0, y: 0 });
  }, [
    afterImageDimensions, 
    beforeImageDimensions, 
    imageDimensions, 
    comparisonMode, 
    beforeImage, 
    afterImage,
    isEditing,
    isFilling
  ]);

  const fitToHeight = useCallback(() => {
    const masterDimensions = afterImageDimensions || imageDimensions;
    if (!masterDimensions || !containerRef.current) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const containerHeight = containerRef.current.clientHeight;
    if (containerHeight <= 0) return;
    const { height: imgHeight } = masterDimensions;
    const scaleY = containerHeight / imgHeight;
    setZoom(scaleY > 0 ? scaleY : 1);
    setPan({ x: 0, y: 0 });
  }, [afterImageDimensions, imageDimensions]);

  const fitAllForEditing = useCallback(() => {
    const dims = afterImageDimensions || imageDimensions;
    if (!dims || !containerRef.current) {
        setEditZoom(1);
        setEditPan({ x: 0, y: 0 });
        return;
    }

    const containerWidth = containerRef.current.clientWidth;
    const containerHeight = containerRef.current.clientHeight;
    
    if (containerWidth <= 0 || containerHeight <= 0) return;

    const { width: imgWidth, height: imgHeight } = dims;

    const scaleX = containerWidth / imgWidth;
    const scaleY = containerHeight / imgHeight;

    const newZoom = Math.min(scaleX, scaleY) * 0.95;

    setEditZoom(newZoom > 0 ? newZoom : 1);
    setEditPan({ x: 0, y: 0 });
  }, [afterImageDimensions, imageDimensions]);
  
  const setZoomAndCenter = (newZoom: number) => {
    setZoom(newZoom);
    setPan({ x: 0, y: 0 });
  }

  useEffect(() => {
    if (hasImage && !isEditing) {
        const timer = setTimeout(() => fitAll(), 50);
        return () => clearTimeout(timer);
    }
  }, [hasImage, afterImage, afterImageDimensions, comparisonMode, isEditing, isFilling, fitAll]);


  useEffect(() => {
    if (!hasImage) return;
    const handleResize = () => {
        if (isEditing) {
            fitAllForEditing();
        } else {
            fitAll();
        }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [hasImage, isEditing, isFilling, fitAll, fitAllForEditing]);
  
  useEffect(() => {
    if (isEditing) {
      fitAllForEditing();
    } else if (prevIsEditing.current && !isEditing) {
      fitAll();
    }
    prevIsEditing.current = isEditing;
  }, [isEditing, fitAll, fitAllForEditing]);
  
  useEffect(() => {
    if (!isEditing && !isFilling) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDrawingCrop) {
          setIsDrawingCrop(false);
          setCropBox(null); 
        } else if (isCropping) {
          setIsCropping(false);
        } else if (isEditing) {
          handleCancelEdits();
        } else if (isFilling) {
          setIsFilling(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isEditing, isFilling, isCropping, isDrawingCrop]);

  const handleWheel = (e: React.WheelEvent) => {
    if (!hasImage || isCropping || isFilling) return;
    e.preventDefault();
    const scaleAmount = 0.1;
    const newZoomFunc = (currentZoom: number) => Math.min(Math.max(0.1, currentZoom * (1 - e.deltaY * scaleAmount * 0.1)), 10);
    
    if (isEditing) {
        setEditZoom(newZoomFunc);
    } else {
        setZoom(newZoomFunc);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!hasImage || isFilling) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (isCropping || selectedResult?.itemType === 'video') return;
    
    e.preventDefault();
    setIsPanning(true);
    if (isEditing) {
        setStartPan({ x: e.clientX - editPan.x, y: e.clientY - editPan.y });
    } else {
        setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning || isCropping || isFilling) return;
    e.preventDefault();
    const newPan = { x: e.clientX - startPan.x, y: e.clientY - startPan.y };
    if (isEditing) {
        setEditPan(newPan);
    } else {
        setPan(newPan);
    }
  };

  const handleMouseUpOrLeave = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsPanning(false);
  };
  
  const handleApplyEdits = () => {
    const imageToEdit = afterImage;
    if (!imageToEdit) return;
  
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
  
      const transformedCanvas = document.createElement('canvas');
      const transformedCtx = transformedCanvas.getContext('2d');
      if (!transformedCtx) return;
  
      const straightenRad = straightenAngle * (Math.PI / 180);
      const angle = (rotation * Math.PI / 180) + straightenRad;
  
      const { width: w, height: h } = img;
      const absCos = Math.abs(Math.cos(angle));
      const absSin = Math.abs(Math.sin(angle));
      const newWidth = w * absCos + h * absSin;
      const newHeight = w * absSin + h * absCos;
  
      transformedCanvas.width = newWidth;
      transformedCanvas.height = newHeight;
  
      transformedCtx.translate(newWidth / 2, newHeight / 2);
      transformedCtx.rotate(angle);
      transformedCtx.scale(scaleX, 1);
      transformedCtx.drawImage(img, -w / 2, -h / 2);
  
      let sx, sy, sWidth, sHeight;
  
      if (isCropping && cropBox && imageRef.current && containerRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        
        const displayedWidth = imageRef.current.clientWidth * editZoom;
        const displayedHeight = imageRef.current.clientHeight * editZoom;
        const displayedX = (containerRect.width - displayedWidth) / 2 + editPan.x;
        const displayedY = (containerRect.height - displayedHeight) / 2 + editPan.y;

        const normCropX = Math.min(cropBox.startX, cropBox.endX) - containerRect.left;
        const normCropY = Math.min(cropBox.startY, cropBox.endY) - containerRect.top;
        const normCropWidth = Math.abs(cropBox.endX - cropBox.startX);
        const normCropHeight = Math.abs(cropBox.endY - cropBox.startY);
  
        sx = ((normCropX - displayedX) / displayedWidth) * newWidth;
        sy = ((normCropY - displayedY) / displayedHeight) * newHeight;
        sWidth = (normCropWidth / displayedWidth) * newWidth;
        sHeight = (normCropHeight / displayedHeight) * newHeight;
  
      } else {
        if (!containerRef.current) return;
        const { clientWidth: containerW, clientHeight: containerH } = containerRef.current;
  
        sWidth = containerW / editZoom;
        sHeight = containerH / editZoom;
        sx = (newWidth - sWidth) / 2 - (editPan.x / editZoom);
        sy = (newHeight - sHeight) / 2 - (editPan.y / editZoom);
      }
      
      sWidth = Math.max(1, sWidth);
      sHeight = Math.max(1, sHeight);
  
      canvas.width = Math.round(sWidth);
      canvas.height = Math.round(sHeight);
  
      ctx.drawImage(
        transformedCanvas,
        sx, sy, sWidth, sHeight,
        0, 0, canvas.width, canvas.height
      );
  
      onImageEdited(canvas.toDataURL(mimeType), mimeType);
      handleCancelEdits();
    };
    img.src = imageToEdit;
  };
  
  const resetEditState = () => {
      setRotation(0);
      setScaleX(1);
      setStraightenAngle(0);
      setEditZoom(1);
      setEditPan({ x: 0, y: 0 });
      setIsCropping(false);
      setIsDrawingCrop(false);
      setCropBox(null);
  };
  
  const handleCancelEdits = () => {
      setIsEditing(false);
      resetEditState();
  };
  
  const handleCropMouseDown = (e: React.MouseEvent) => {
    if (!isCropping) return;
    setIsDrawingCrop(true);
    setCropBox({ startX: e.clientX, startY: e.clientY, endX: e.clientX, endY: e.clientY });
  };
  
  const handleCropMouseMove = (e: React.MouseEvent) => {
    if (!isDrawingCrop || !cropBox) return;
    setCropBox({ ...cropBox, endX: e.clientX, endY: e.clientY });
  };
  
  const handleCropMouseUp = () => {
    setIsDrawingCrop(false);
  };

  const getCropBoxStyle = (): React.CSSProperties => {
    if (!cropBox) return { display: 'none' };
    const left = Math.min(cropBox.startX, cropBox.endX);
    const top = Math.min(cropBox.startY, cropBox.endY);
    const width = Math.abs(cropBox.endX - cropBox.startX);
    const height = Math.abs(cropBox.endY - cropBox.startY);
    return {
        position: 'fixed', left, top, width, height,
        border: `2px dashed #facc15`,
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.6)',
        pointerEvents: 'none', zIndex: 45,
    };
  };

  const handleApplyFill = () => {
    if (!maskCanvasRef.current || !fillPrompt) return;

    const screenMaskDataUrl = maskCanvasRef.current.getMaskDataURL();
    if (!screenMaskDataUrl || !imageDimensions) {
        console.error("Could not get mask data or image dimensions");
        return;
    }

    const img = new Image();
    img.onload = () => {
        const fullSizeCanvas = document.createElement('canvas');
        fullSizeCanvas.width = imageDimensions.width;
        fullSizeCanvas.height = imageDimensions.height;
        const ctx = fullSizeCanvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, 0, 0, imageDimensions.width, imageDimensions.height);
            const scaledMaskDataUrl = fullSizeCanvas.toDataURL();
            onGenerateFill(scaledMaskDataUrl, fillPrompt);
        }
    };
    img.src = screenMaskDataUrl;
  };

  const handleEnterEditMode = () => {
    setIsEditing(true);
    setIsCropping(true);
  };

  const handleOpacityInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '') {
        setOverlayOpacity(0);
        return;
    }
    let numericValue = parseInt(value, 10);
    if (isNaN(numericValue)) {
        return;
    }
    const clampedValue = Math.max(0, Math.min(100, numericValue));
    setOverlayOpacity(clampedValue / 100);
  };

  const singleImage = afterImage || beforeImage;
  const isComparisonDisabled = selectedResult?.prompt === 'Image Edited' || selectedResult?.itemType === 'video' || selectedResult?.prompt.startsWith('Magic Fill');
  const isPanDisabled = selectedResult?.itemType === 'video' || (isFilling && !isSpacePressed);

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-400">
          <SpinnerIcon className="h-16 w-16 animate-spin text-yellow-400" />
          <p className="mt-4 text-lg">{promptMode === 'animate' ? t.animatingMessage : t.processingMessage}</p>
          <p className="text-sm">{promptMode === 'animate' ? t.animatingSubMessage : t.processingSubMessage}</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-red-400 bg-red-900/20 p-8 rounded-lg">
          <p className="font-bold text-lg mb-2">{t.errorTitle}</p>
          <p className="text-center">{error}</p>
        </div>
      );
    }

    if (!hasImage) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-gray-400">
          <ImageIcon className="h-24 w-24 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-300">{t.uploadPromptTitle}</h2>
          <p>{t.uploadPromptSubtitle}</p>
          <p className="mt-4 text-sm font-semibold text-yellow-400 uppercase tracking-wider">{t.dragDropHere}</p>
        </div>
      );
    }
    
    if (beforeImage && afterImage && comparisonMode === 'slider' && !isEditing && !isFilling) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center">
          <ComparisonSlider 
            before={beforeImage} after={afterImage} zoom={zoom} pan={pan}
            beforeImageDimensions={beforeImageDimensions} afterImageDimensions={afterImageDimensions}
            onPanMouseDown={handleMouseDown} isPanning={isPanning}
          />
        </div>
      );
    }

    if (beforeImage && afterImage && comparisonMode === 'overlay' && !isEditing && !isFilling) {
        const baseTransform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`;
        const baseStyle: React.CSSProperties = {
            position: 'absolute',
            transition: isPanning ? 'none' : 'transform 0.1s',
            maxWidth: 'none', maxHeight: 'none',
            width: 'auto', height: 'auto',
        };
  
        return (
            <div className="w-full h-full flex items-center justify-center">
                <img
                    src={beforeImage}
                    alt={t.beforeLabel}
                    style={{ ...baseStyle, transform: baseTransform }}
                    className="object-contain rounded-lg shadow-md"
                />
                <img
                    src={afterImage}
                    alt={t.afterLabel}
                    style={{ ...baseStyle, transform: baseTransform, opacity: overlayOpacity }}
                    className="object-contain rounded-lg shadow-md"
                />
            </div>
        );
      }
    
    if (beforeImage && afterImage && comparisonMode === 'side' && !isEditing && !isFilling) {
      const scaleCorrection = (beforeImageDimensions && afterImageDimensions && beforeImageDimensions.width > 0)
        ? afterImageDimensions.width / beforeImageDimensions.width : 1;

      const baseTransform = `translate(${pan.x}px, ${pan.y}px)`;
      const baseStyle: Omit<React.CSSProperties, 'transform'> = {
          transition: isPanning ? 'none' : 'transform 0.1s', maxWidth: 'none', maxHeight: 'none',
          width: 'auto', height: 'auto',
      };
      const beforeTransformStyle: React.CSSProperties = { ...baseStyle, transform: `${baseTransform} scale(${zoom * scaleCorrection})` };
      const afterTransformStyle: React.CSSProperties = { ...baseStyle, transform: `${baseTransform} scale(${zoom})` };

      return (
        <div className="grid grid-cols-2 gap-4 w-full h-full p-4">
          <div className="flex flex-col items-center justify-start overflow-hidden">
            <div className="relative w-full h-full flex items-center justify-center">
              <div className="absolute top-2 left-2 z-10 bg-black/50 text-gray-100 text-sm px-2 py-1 rounded-md pointer-events-none">
                <h3 className="font-semibold">{t.beforeLabel}</h3>
                {beforeImageDimensions && (<p className="text-xs text-gray-300">{`${beforeImageDimensions.width} x ${beforeImageDimensions.height} px`}</p>)}
              </div>
              <img key={beforeImage} src={beforeImage} alt={t.beforeLabel} style={beforeTransformStyle} className="object-contain rounded-lg shadow-md" />
            </div>
          </div>
          <div className="flex flex-col items-center justify-start overflow-hidden">
            <div className="relative w-full h-full flex items-center justify-center">
              <div className="absolute top-2 left-2 z-10 bg-black/50 text-sm px-2 py-1 rounded-md pointer-events-none">
                <h3 className="font-semibold text-yellow-300">{t.afterLabel}</h3>
                 {afterImageDimensions && (<p className="text-xs text-gray-100">{`${afterImageDimensions.width} x ${afterImageDimensions.height} px`}</p>)}
              </div>
              <img key={afterImage} src={afterImage} alt={t.afterLabel} style={afterTransformStyle} className="object-contain rounded-lg shadow-md" />
            </div>
          </div>
        </div>
      )
    }

    if (singleImage) {
        if (selectedResult?.itemType === 'video' && selectedResult.videoUrl) {
            return (
                <div className="absolute inset-0 w-full h-full flex items-center justify-center p-4">
                    <video key={selectedResult.id} src={selectedResult.videoUrl} className="w-full h-full object-contain rounded-lg shadow-lg"
                        autoPlay loop muted playsInline />
                </div>
            )
        }
        
        const staticTransform = `rotate(${rotation}deg) scaleX(${scaleX}) rotate(${straightenAngle}deg)`;
        const viewTransform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`;
        const editViewTransform = `translate(${editPan.x}px, ${editPan.y}px) scale(${editZoom})`;
        const transformStyle: React.CSSProperties = { 
            transform: isEditing ? `${editViewTransform} ${staticTransform}` : viewTransform,
            transition: isPanning ? 'none' : 'transform 0.1s',
            maxWidth: 'none', maxHeight: 'none', width: 'auto', height: 'auto',
            opacity: isFilling ? 0.8 : 1
        };

        return (
            <div className="absolute inset-0 w-full h-full flex items-center justify-center p-4">
                <img ref={imageRef} src={singleImage} alt="Display" style={transformStyle} className="object-contain rounded-lg shadow-lg"/>
                 {isFilling && containerRef.current && (
                    <MaskCanvas
                        ref={maskCanvasRef}
                        width={containerRef.current.clientWidth}
                        height={containerRef.current.clientHeight}
                        brushSize={brushSize}
                        brushColor="#ef4444" // red-500
                        command={maskCanvasCmd}
                        onCommandComplete={() => setMaskCanvasCmd(null)}
                    />
                )}
            </div>
        );
    }

    return null;
  };

  return (
    <main className="flex-grow flex flex-col items-center justify-center p-4 bg-gray-900 relative">
      {isCropping && <div style={getCropBoxStyle()}></div>}
      
      {isFilling && (
        <div 
          className="absolute z-50 transition-transform duration-75"
          style={{ 
            top: '24px', 
            left: '50%', 
            transform: `translateX(-50%) translate(${fillToolbarPos.x}px, ${fillToolbarPos.y}px)` 
          }}
        >
          <FillToolbar
              prompt={fillPrompt}
              setPrompt={setFillPrompt}
              brushSize={brushSize}
              setBrushSize={setBrushSize}
              onApply={handleApplyFill}
              onCancel={() => setIsFilling(false)}
              onUndo={() => setMaskCanvasCmd('undo')}
              onRedo={() => setMaskCanvasCmd('redo')}
              onClear={() => setMaskCanvasCmd('clear')}
              onDragStart={(e) => handleToolbarDragStart(e, 'fill')}
          />
        </div>
      )}

      {isEditing && (
         <div 
           className="absolute z-50 p-2.5 flex flex-col gap-2.5 bg-gray-900/95 backdrop-blur-xl rounded-xl shadow-2xl border border-white/10 min-w-[360px] select-none transition-transform duration-75"
           style={{ 
             top: '24px', 
             left: '50%', 
             transform: `translateX(-50%) translate(${editToolbarPos.x}px, ${editToolbarPos.y}px)` 
           }}
         >
             {/* Row 1: Transformation & Navigation */}
             <div className="flex items-center justify-between gap-4">
                 <div className="flex items-center gap-0.5">
                     <div 
                       className="p-1 cursor-grab active:cursor-grabbing text-white/40 hover:text-white/80 transition-colors mr-1"
                       onMouseDown={(e) => handleToolbarDragStart(e, 'edit')}
                     >
                       <GripVerticalIcon className="w-5 h-5" />
                     </div>
                     <button 
                       title={t.cropTitle} 
                       onClick={() => setIsCropping(c => !c)} 
                       className={`p-2 rounded-lg transition-all duration-200 ${isCropping ? 'bg-yellow-400 text-gray-900 shadow-lg shadow-yellow-400/20' : 'text-gray-400 hover:bg-white/10 hover:text-white'}`}
                     >
                       <CropIcon className="w-5 h-5"/>
                     </button>
                     <div className="w-px h-4 bg-white/10 mx-1.5"></div>
                     <button title={t.rotateLeft90Title} onClick={() => setRotation(r => (r - 90 + 360) % 360)} className="p-2 text-gray-400 rounded-lg hover:bg-white/10 hover:text-white transition-all"><RotateLeft90Icon className="w-5 h-5"/></button>
                     <button title={t.rotateRight90Title} onClick={() => setRotation(r => (r + 90) % 360)} className="p-2 text-gray-400 rounded-lg hover:bg-white/10 hover:text-white transition-all"><RotateRight90Icon className="w-5 h-5"/></button>
                     <button title={t.flipTitle} onClick={() => setScaleX(s => s * -1)} className="p-2 text-gray-400 rounded-lg hover:bg-white/10 hover:text-white transition-all"><FlipIcon className="w-5 h-5"/></button>
                 </div>
                 
                 <div className="flex items-center gap-0.5">
                     <button title={t.zoomOutTitle} onClick={() => setEditZoom(z => Math.max(0.1, z / 1.1))} className="p-2 text-gray-400 rounded-lg hover:bg-white/10 hover:text-white transition-all"><MinusIconCircle className="w-5 h-5"/></button>
                     <button title={t.zoomInTitle} onClick={() => setEditZoom(z => Math.min(10, z * 1.1))} className="p-2 text-gray-400 rounded-lg hover:bg-white/10 hover:text-white transition-all"><PlusIconCircle className="w-5 h-5"/></button>
                     <div className="w-px h-4 bg-white/10 mx-1.5"></div>
                     <button title={t.resetEditsTitle} onClick={resetEditState} className="p-2 text-gray-400 rounded-lg hover:bg-white/10 hover:text-white transition-all"><ResetIcon className="w-5 h-5"/></button>
                 </div>
             </div>

             {/* Row 2: Precision & Actions */}
             <div className="flex items-center gap-4 pt-2 border-t border-white/5">
                 <div className="flex items-center gap-3 flex-grow">
                     <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest whitespace-nowrap">{t.straightenLabel}</span>
                     <input 
                       type="range" 
                       id="straighten" 
                       min="-15" 
                       max="15" 
                       step="0.5" 
                       value={straightenAngle} 
                       onChange={e => setStraightenAngle(parseFloat(e.target.value))} 
                       className="flex-grow h-1 bg-gray-700 rounded-full appearance-none cursor-pointer accent-yellow-400"
                     />
                     <span className="text-[11px] font-mono w-10 text-yellow-400/90 text-right tabular-nums">{straightenAngle.toFixed(1)}°</span>
                 </div>
                 
                 <div className="flex items-center gap-1.5 pl-2 border-l border-white/5">
                     <button title={t.cancelEditsTitle} onClick={handleCancelEdits} className="p-2 text-gray-400 rounded-lg hover:bg-red-500/10 hover:text-red-400 transition-all"><XIcon className="w-5 h-5"/></button>
                     <button title={t.applyEditsTitle} onClick={handleApplyEdits} className="p-2 text-gray-900 bg-yellow-400 rounded-lg hover:bg-yellow-300 shadow-lg shadow-yellow-400/20 transition-all"><CheckIcon className="w-5 h-5"/></button>
                 </div>
             </div>
         </div>
      )}
      <div 
        ref={containerRef}
        className={`w-full flex-grow bg-black/20 rounded-lg flex items-center justify-center overflow-hidden shadow-2xl relative ${hasImage ? (isFilling ? 'cursor-crosshair' : (isCropping ? 'cursor-crosshair' : (isPanDisabled ? 'cursor-default' : (isPanning ? 'cursor-grabbing' : 'cursor-grab')))) : 'cursor-default'}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isCropping && (
            <div className="absolute inset-0 z-40"
                onMouseDown={handleCropMouseDown} onMouseMove={handleCropMouseMove}
                onMouseUp={handleCropMouseUp} onMouseLeave={handleCropMouseUp} />
        )}
        <div className={`w-full h-full transition-colors duration-300 ${isDragging ? 'bg-yellow-900/20' : ''}`}>
             <div className={`w-full h-full border-2 border-dashed rounded-lg ${isDragging ? 'border-yellow-400' : 'border-transparent'}`}>
                {renderContent()}
             </div>
        </div>
      </div>
      {hasImage && !isEditing && !isFilling && (
        <div className="flex-shrink-0 mt-4 z-10 p-2 flex items-center flex-wrap gap-2 bg-gray-800 rounded-lg shadow-lg border border-gray-700 w-full max-w-4xl">
          <div className="flex items-center gap-2">
            <button onMouseDown={(e) => e.stopPropagation()} onClick={handleEnterEditMode} disabled={selectedResult?.itemType === 'video'} className={`px-3 py-1 text-sm rounded-md transition whitespace-nowrap bg-gray-700 text-gray-300 hover:bg-gray-600 flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed`}>
              <CropIcon className="w-4 h-4" />
              <span>{t.editBtn}</span>
            </button>
            <button onMouseDown={(e) => e.stopPropagation()} onClick={() => setIsFilling(true)} disabled={selectedResult?.itemType === 'video'} className={`px-3 py-1 text-sm rounded-md transition whitespace-nowrap bg-gray-700 text-gray-300 hover:bg-gray-600 flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed`}>
              <MagicWandIcon className="w-4 h-4" />
              <span>{t.magicFillBtn}</span>
            </button>
          </div>

          <div className="w-px h-5 bg-gray-600 mx-1"></div>

          <div className="flex items-center gap-2">
            <ViewModeControl 
                comparisonMode={comparisonMode}
                setComparisonMode={setComparisonMode}
                disabled={isComparisonDisabled}
            />
            {comparisonMode === 'overlay' && !isComparisonDisabled && (
                 <div className="flex items-center space-x-2">
                    <label htmlFor="opacity-slider" className="text-sm text-gray-300">{t.opacityLabel}</label>
                    <input 
                        type="range" 
                        id="opacity-slider" 
                        min="0" max="1" 
                        step="0.01" 
                        value={overlayOpacity} 
                        onChange={e => setOverlayOpacity(parseFloat(e.target.value))} 
                        className="w-24"
                        aria-label={t.opacityLabel}
                    />
                    <input
                        type="number"
                        min="0"
                        max="100"
                        value={Math.round(overlayOpacity * 100)}
                        onChange={handleOpacityInputChange}
                        className="w-16 bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-center text-sm text-gray-100 focus:ring-1 focus:ring-yellow-400 focus:border-yellow-400"
                        aria-label={`${t.opacityLabel} (%)`}
                    />
                 </div>
            )}
            <ZoomControl 
              zoom={zoom} 
              fitAll={fitAll} 
              fitToHeight={fitToHeight} 
              setZoomAndCenter={setZoomAndCenter} 
              disabled={isPanDisabled} 
            />
          </div>

          <div className="flex-grow"></div>

          <div className="flex items-center gap-2">
            <a 
              href="https://blender.atdigit.tech/" 
              target="_blank" 
              rel="noopener noreferrer"
              title="Blender" 
              className="w-10 h-8 rounded-md transition bg-gray-700 hover:bg-gray-600 flex items-center justify-center p-1.5"
            >
                <img src="/assets/blender.svg" alt="Blender" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </a>
            <a 
              href="https://atdigit.tech/" 
              target="_blank" 
              rel="noopener noreferrer"
              title="ATDIGIT" 
              className="w-10 h-8 rounded-md transition bg-gray-700 hover:bg-gray-600 flex items-center justify-center p-1.5"
            >
                <img src="https://blender.atdigit.tech/images/ATDIGIT_Logo.svg" alt="ATDIGIT" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </a>
          </div>
        </div>
      )}
    </main>
  );
};

export default CenterPanel;