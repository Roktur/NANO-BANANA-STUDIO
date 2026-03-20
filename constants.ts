import { PresetPrompt } from "./types";

export const APP_VERSION = "V 3.1.2";

export const IMAGE_MODELS = [
  { id: "gemini-2.5-flash-image", name: "Nano Banana Base", isPaid: false },
  { id: "gemini-3.1-flash-image-preview", name: "Nano Banana V2", isPaid: true },
  { id: "gemini-3-pro-image-preview", name: "Nano Banana Pro", isPaid: true },
];

export const VIDEO_MODELS = [
  { id: "veo-2.0-generate-001", name: "Veo Base", isPaid: false },
  { id: "veo-3.1-fast-generate-preview", name: "Veo V2", isPaid: true },
  { id: "veo-3.1-generate-preview", name: "Veo Pro", isPaid: true },
];

export const RESOLUTION_OPTIONS = [
  { id: "512px", name: "512px" },
  { id: "1K", name: "1K" },
  { id: "2K", name: "2K" },
  { id: "4K", name: "4K" },
];

export const VIDEO_RESOLUTION_OPTIONS = [
  { id: "720p", name: "720p" },
  { id: "1080p", name: "1080p" },
];

export const PRESET_PROMPTS: PresetPrompt[] = [
  { id: "retouch_base", prompt: "Retouch this photo" },
  { id: "retouch_colorize", prompt: "Colorize photo and enhance details" },
  { id: "retouch_remove_dust", prompt: "Remove dust and scratches" },
  { id: "retouch_enhance_clarity", prompt: "Enhance image detail and clarity without altering composition" },
  { id: "retouch_sharpen", prompt: "Restore and sharpen faded image" },
  { id: "retouch_fix_damage", prompt: "Fix damage and improve overall quality" },
  { id: "retouch_brighten", prompt: "Brighten and contrast enhance old photo" },
  { id: "retouch_restore_colors", prompt: "Restore faded colors to be vibrant and natural" },
  { id: "retouch_remove_frame", prompt: "Remove photo frame and repair torn edges" },
  { id: "retouch_improve_skin", prompt: "Improve skin texture and reduce facial blemishes" },
  { id: "retouch_remove_noise", prompt: "Remove digital noise and grain from the photo" },
  { id: "retouch_soft_focus", prompt: "Apply a dreamy soft-focus effect" },
];

export const EXPERIMENTAL_PRESET_PROMPTS: PresetPrompt[] = [];

export const COLOR_PRESET_PROMPTS: PresetPrompt[] = [
  { id: "color_sepia", prompt: "Apply a warm sepia tone for a classic, nostalgic look." },
  { id: "color_teal_orange", prompt: "Apply a modern cinematic teal and orange color grade." },
  { id: "color_vintage_film", prompt: "Emulate the look of vintage film stock with subtle grain and faded colors." },
  { id: "color_noir", prompt: "Convert to a high-contrast, dramatic black and white noir style." },
  { id: "color_lomo", prompt: "Apply a Lomography effect with high contrast, heavy vignetting, and saturated colors." },
];

export const EXPERIMENTAL_COLOR_PRESET_PROMPTS: PresetPrompt[] = [
    { id: "color_cross_process", prompt: "Apply a cross-processing effect with skewed colors and high contrast." },
    { id: "color_bleach_bypass", prompt: "Emulate a bleach bypass effect with reduced saturation and high grain." },
    { id: "color_infrared", prompt: "Simulate a dreamy, surreal infrared photo effect." },
    { id: "color_duotone", prompt: "Apply a striking duotone color effect." },
    { id: "color_solarize", prompt: "Create a solarization effect with inverted tones." }
];

export const REIMAGINE_PRESET_PROMPTS: PresetPrompt[] = [
    { id: "reimagine_studio_portrait", prompt: "Studio portrait of the subject(s) in modern, plain clothing against a light background." },
    { id: "reimagine_futuristic_city", prompt: "Place the subject(s) in a futuristic city with flying cars." },
    { id: "reimagine_ancient_jungle", prompt: "Reimagine the person(s) as explorers in a lush, ancient jungle." },
    { id: "reimagine_sunny_beach", prompt: "Show the subject(s) on a beautiful, sunny beach at sunset." },
    { id: "reimagine_rustic_cabin", prompt: "Depict the person(s) in a cozy, rustic cabin with a fireplace." },
    { id: "reimagine_fantasy_forest", prompt: "Transform the scene into a vibrant, fantastical forest with glowing plants." },
    { id: "reimagine_film_noir", prompt: "Place the character(s) in a classic, black-and-white film noir scene." },
    { id: "reimagine_art_deco", prompt: "Dress the person(s) in elegant 1920s Art Deco fashion." },
    { id: "reimagine_cyberpunk", prompt: "Change the outfits to rugged, futuristic cyberpunk gear." },
    { id: "reimagine_medieval", prompt: "Place the subject(s) in royal, medieval-era attire." },
    { id: "reimagine_zen_garden", prompt: "Reimagine the scene as a serene zen garden with cherry blossoms." },
    { id: "reimagine_steampunk", prompt: "Place the subject(s) in a bustling steampunk city with brass machinery." },
];

export const EXPERIMENTAL_REIMAGINE_PRESET_PROMPTS: PresetPrompt[] = [
    { id: "reimagine_watercolor", prompt: "Recreate the photo as a soft, vibrant watercolor painting." },
    { id: "reimagine_pop_art", prompt: "Transform the image into a bold, colorful pop art style, like Andy Warhol." },
    { id: "reimagine_sci_fi", prompt: "Depict the subject(s) as characters on the cover of a 1950s science fiction novel." },
    { id: "reimagine_pencil_sketch", prompt: "Reimagine the photo as a detailed, black and white pencil sketch." },
    { id: "reimagine_impressionist", prompt: "Transform the image into an impressionist painting with visible, textured brush strokes." },
];

export const ANIMATE_PRESET_PROMPTS: PresetPrompt[] = [
    { id: "animate_gentle_breeze", prompt: "A gentle breeze makes the hair and clothes move subtly." },
    { id: "animate_camera_zoom_in", prompt: "A slow, dramatic zoom-in on the main subject." },
    { id: "animate_falling_leaves", prompt: "Autumn leaves gently fall around the subject(s)." },
    { id: "animate_steam", prompt: "Steam rises from a cup of coffee or a plate of food in the image." },
    { id: "animate_blinking", prompt: "The person in the photo slowly blinks their eyes." },
    { id: "animate_sun_rays", prompt: "Sun rays or lens flare slowly move across the scene." },
    { id: "animate_rain", prompt: "Gentle rain falls in the background." },
    { id: "animate_twinkling_stars", prompt: "If there's a night sky, make the stars twinkle." },
    { id: "animate_water_ripple", prompt: "Create a subtle ripple effect on any visible water surface." },
    { id: "animate_look_sideways", prompt: "The subject slowly looks to the side and then back." },
    { id: "animate_nod", prompt: "The subject gives a slow, gentle nod." },
    { id: "animate_camera_dolly", prompt: "A smooth dolly camera movement from left to right." },
];

export const EXPERIMENTAL_ANIMATE_PRESET_PROMPTS: PresetPrompt[] = [
  { id: "animate_sparkles", prompt: "Add subtle, magical sparkles that gently float across the image." },
  { id: "animate_head_tilt", prompt: "The subject performs a slow, curious head tilt." },
  { id: "animate_fireflies", prompt: "Blinking fireflies drift peacefully through the scene at dusk." },
  { id: "animate_snow", prompt: "Falling snow gently covers the scene." },
  { id: "animate_smile", prompt: "The subject gives a subtle, gentle smile." },
];

export const REMOVE_BG_PRESET_PROMPTS: PresetPrompt[] = [
    { id: "remove_bg_transparent", prompt: "Remove the background, making it transparent. Output as a PNG." },
    { id: "remove_bg_chroma_key", prompt: "Isolate the main subject(s) and place them on a standard chroma key green background (#00FF00)." },
    { id: "remove_bg_custom", prompt: "Isolate the main subject(s) and place them in a new scene: [DESCRIBE SCENE HERE]." },
];

export const EXPERIMENTAL_REMOVE_BG_PRESET_PROMPTS: PresetPrompt[] = [
    { id: "remove_bg_pose_change", prompt: "Analyze the main subject. Change their pose to '[DESCRIBE POSE HERE]' and place them against a new background: '[DESCRIBE BACKGROUND HERE]'." },
];