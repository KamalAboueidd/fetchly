export const TEXT_MODEL = "openai/gpt-oss-120b";
export const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";
export const VISION_FALLBACK_MODEL = "meta-llama/llama-4-maverick-17b-16e-instruct";
export const STT_MODEL = "whisper-large-v3";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export const LIMITS = {
  MAX_TURNS: 40,
  MAX_USER_MSG_CHARS: 2000,
  MAX_OUTPUT_TOKENS: 2048,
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
