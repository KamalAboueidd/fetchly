export const TEXT_MODEL = "llama-3.3-70b-versatile";
export const VISION_MODEL = "llama-3.2-11b-vision-preview";
export const STT_MODEL = "whisper-large-v3";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export const LIMITS = {
  MAX_TURNS: 20,
  MAX_USER_MSG_CHARS: 2000,
  MAX_OUTPUT_TOKENS: 900,
  MAX_IMAGES: 2,
  MAX_IMAGE_BYTES: 4 * 1024 * 1024, // 4 MB
  MAX_TOOL_CALLS: 4,
  MAX_TOOL_RESULTS: 8,
  MAX_RECOMMENDATIONS: 5,
  MAX_REASON_CHARS: 160,
  PER_VISITOR_LIMIT: 12, // per 10 minutes
  PER_VISITOR_PERIOD_SEC: 600,
  DEFAULT_DAILY_CAP: 300,
};
