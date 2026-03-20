
import { GoogleGenAI, Modality } from "@google/genai";

function getApiKey(): string {
  const key = process.env.API_KEY || process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("Gemini API key not found in environment variables.");
  }
  return key;
}

export async function checkApiKey(modelId: string) {
  const isPaidModel = modelId.includes('pro') || modelId.includes('3.1') || modelId.includes('veo-3.1');
  if (isPaidModel && window.aistudio) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
      // Guideline: Assume success after openSelectKey() to avoid race conditions
    }
  }
}

async function handleApiError(error: any, modelId: string): Promise<never> {
  console.error("Error calling Gemini API:", error);
  
  const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
  
  // Guideline: If request fails with 403 or "Requested entity was not found", prompt for key again
  if (errorMessage.includes("403") || errorMessage.includes("PERMISSION_DENIED") || errorMessage.includes("Requested entity was not found")) {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
    }
    throw new Error("Permission denied. Please ensure you have selected a valid API key with billing enabled.");
  }

  if (errorMessage.includes('quota') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
    throw new Error(`QUOTA_EXCEEDED: You have exceeded your API quota. To prevent further errors, the process button will be disabled for 60 seconds.`);
  }

  if (errorMessage.startsWith('Request was blocked') || 
      errorMessage.startsWith('The model did not return') || 
      errorMessage.startsWith('Model returned text') ||
      errorMessage.startsWith('Video generation failed')) {
      throw new Error(errorMessage);
  }

  throw new Error(`Gemini API Error: ${errorMessage}`);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timeoutId: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs);
  });
  
  try {
    const result = await Promise.race([promise, timeoutPromise]);
    return result;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function resizeImageIfNeeded(base64Data: string, mimeType: string, maxDimension: number = 1536): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.width <= maxDimension && img.height <= maxDimension) {
        resolve(base64Data);
        return;
      }

      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDimension) {
          height *= maxDimension / width;
          width = maxDimension;
        }
      } else {
        if (height > maxDimension) {
          width *= maxDimension / height;
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Data);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const resizedBase64 = canvas.toDataURL(mimeType, 0.9).split(',')[1];
      resolve(resizedBase64);
    };
    img.onerror = () => resolve(base64Data);
    img.src = `data:${mimeType};base64,${base64Data}`;
  });
}

async function callGeminiForImage(
  base64ImageData: string,
  mimeType: string,
  prompt: string,
  modelId: string = 'gemini-2.5-flash-image',
  imageSize: string = '1K'
): Promise<{ imageUrl: string; mimeType: string } | null> {
  await checkApiKey(modelId);
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const fullPrompt = `You are an AI photo editing tool. Your only function is to modify the provided image according to the user's text instruction and output the resulting image. Do not reply with text. Do not ask for clarification. The user's instruction is: "${prompt}"`;
  
  try {
    // Resize image if it's too large to prevent timeouts and API issues
    const processedBase64 = await resizeImageIfNeeded(base64ImageData, mimeType, 2048);

    const response = await withTimeout(
      ai.models.generateContent({
        model: modelId,
        contents: {
          parts: [
            {
              inlineData: {
                data: processedBase64,
                mimeType: mimeType,
              },
            },
            {
              text: fullPrompt,
            },
          ],
        },
        config: {
          responseModalities: [Modality.IMAGE, Modality.TEXT],
          imageConfig: {
            aspectRatio: "1:1",
            imageSize: (modelId.includes('3.1') || modelId.includes('pro')) ? imageSize : undefined
          }
        },
      }),
      180000, // Increased to 3 minutes timeout
      "Image generation timed out. This often happens with very large images or complex prompts. Please try again with a simpler prompt or a different model."
    );

    if (!response.candidates || response.candidates.length === 0) {
      if (response.promptFeedback?.blockReason) {
        throw new Error(`Request was blocked: ${response.promptFeedback.blockReason}. Please adjust your prompt or image.`);
      }
      throw new Error("The model did not return any content. Please try a different prompt.");
    }
    
    const candidate = response.candidates[0];
    const imagePart = candidate.content?.parts?.find(part => part.inlineData);

    if (imagePart && imagePart.inlineData) {
      const restoredBase64 = imagePart.inlineData.data;
      const restoredMimeType = imagePart.inlineData.mimeType;
      return {
        imageUrl: `data:${restoredMimeType};base64,${restoredBase64}`,
        mimeType: restoredMimeType,
      };
    }
    
    const textResponse = response.text.trim();
    if (textResponse) {
      throw new Error(`Model returned text instead of an image: "${textResponse}"`);
    }

    return null;

  } catch (error) {
    return handleApiError(error, modelId);
  }
}

export function restorePhoto(
  base64ImageData: string,
  mimeType: string,
  prompt: string,
  modelId?: string,
  imageSize?: string
): Promise<{ imageUrl: string; mimeType: string } | null> {
  return callGeminiForImage(base64ImageData, mimeType, prompt, modelId, imageSize);
}

export async function generateInpaintedImage(
  base64ImageData: string,
  mimeType: string,
  maskDataUrl: string,
  userPrompt: string,
  modelId?: string,
  imageSize?: string
): Promise<{ imageUrl: string; mimeType: string } | null> {
  try {
    // 1. Create the marked image for analysis
    const image = new Image();
    image.src = `data:${mimeType};base64,${base64ImageData}`;
    await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = (err) => reject(new Error("Failed to load base image for inpainting."));
    });

    const maskImage = new Image();
    maskImage.src = maskDataUrl;
    await new Promise((resolve, reject) => {
        maskImage.onload = resolve;
        maskImage.onerror = (err) => reject(new Error("Failed to load mask image for inpainting."));
    });

    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("Canvas context failed");
    
    ctx.drawImage(image, 0, 0);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(maskImage, 0, 0, image.width, image.height);

    const markedImageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const markedImageBase64 = markedImageDataUrl.split(',')[1];
    
    // Resize marked image for analysis to prevent timeouts
    const processedMarkedBase64 = await resizeImageIfNeeded(markedImageBase64, 'image/jpeg', 1024);
    
    // 2. Step 1: AI analysis of the masked area
    const analysisPrompt = "You are an expert scene analyst. I will provide you with an image that has a semi-transparent colored overlay on it. Your task is to provide a very dense, semantic description of the area covered by the overlay. Be specific about surfaces, objects, and spatial relationships. This description will be used to guide another AI in regenerating this area.";
    
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const analysisResponse = await withTimeout(
        ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: {
                parts: [
                    { inlineData: { data: processedMarkedBase64, mimeType: 'image/jpeg' } },
                    { text: analysisPrompt }
                ]
            }
        }),
        60000, // 1 minute timeout for analysis
        "Scene analysis timed out. Please try again."
    );
    const semanticAreaDescription = analysisResponse.text;

    if (!semanticAreaDescription || semanticAreaDescription.trim().length === 0) {
        throw new Error("Analysis model failed to describe the selected area. The area might be too small or unclear.");
    }
    
    // 3. Step 2: AI generation of the new content
    const generationPrompt = `You are a visual composition expert and photo editor. Your task is to seamlessly edit a 'scene' image. Do not alter the entire image, only the specified region. **Region to edit Description:** '${semanticAreaDescription}'. **Edit instruction:** 'Regenerate this area to include: ${userPrompt}'. The edit must perfectly match the original scene's style, lighting, shadows, and perspective. The output should ONLY be the final, edited image.`;
    
    return callGeminiForImage(base64ImageData, mimeType, generationPrompt, modelId, imageSize);

  } catch (error) {
    return handleApiError(error, modelId || 'gemini-3-flash-preview');
  }
}

export async function animatePhoto(
  base64ImageData: string,
  mimeType: string,
  prompt: string,
  modelId: string = 'veo-3.1-fast-generate-preview',
  resolution: string = '720p'
): Promise<Blob | null> {
    try {
        await checkApiKey(modelId);
        const ai = new GoogleGenAI({ apiKey: getApiKey() });
        let operation = await ai.models.generateVideos({
            model: modelId,
            prompt: prompt,
            image: {
                imageBytes: base64ImageData,
                mimeType: mimeType,
            },
            config: {
                numberOfVideos: 1,
                resolution: resolution as '720p' | '1080p'
            }
        });

        let attempts = 0;
        const maxAttempts = 60; // 10 minutes max (60 * 10s)
        
        while (!operation.done && attempts < maxAttempts) {
            attempts++;
            await new Promise(resolve => setTimeout(resolve, 10000));
            try {
                operation = await ai.operations.getVideosOperation({ operation: operation });
            } catch (pollError) {
                console.error("Error polling video operation:", pollError);
                // If it's a transient error, we might want to retry, but for now let's just count it as an attempt
            }
        }
        
        if (!operation.done) {
            throw new Error("Video generation is taking too long. Please check your history in a few minutes.");
        }
        
        if (operation.error) {
            throw new Error(`Video generation failed: ${operation.error.message}`);
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        
        if (downloadLink) {
            const fetchUrl = `${downloadLink}&key=${getApiKey()}`;
            const videoResponse = await fetch(fetchUrl);
            if (!videoResponse.ok) {
                throw new Error(`Failed to download video file (status: ${videoResponse.status})`);
            }
            const videoBlob = await videoResponse.blob();
            return videoBlob;
        }
        
        throw new Error("The model did not return a video. Please try a different prompt.");

    } catch (error) {
        return handleApiError(error, modelId);
    }
}
