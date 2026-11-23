export const SHOW_PRODUCT_CARDS = true;

export const COMPARE_ROWS_READY = {
  limits: true,
  keys: true,
  deadFlagged: true,
  readyCode: true,
  tryIt: true,
  dailyChecks: false,
  collections: true,
  bilingual: false,
};

export const COMPARE_STICKY_LABEL = false;

export const EXPLORER_TRY_IT_READY = true;

export const SITE = {
  githubUrl: "https://github.com/KamalAboueidd/fetchly",
  xUrl: "https://x.com/kamalaboueidd",
  authorName: "Kamal Abou Eid",
  authorUrl: "https://kamalaboueidd.site",
  contactUrl: "https://www.kamalaboueidd.site/#contact",
  supportUrl: "",
  showLogoWatermark: false,
  showLocation: false,
};

export const EXPLORER_PAGE = "/explorer";
export const COLLECTIONS_PAGE = "/collections";
export const COMPARE_PAGE = "/compare";

export const PROXY_URL = "https://fetchly-proxy.kamalaboueid.workers.dev";
export const PROXY_READY = (PROXY_URL as string) !== "";

export const FEATURES = {
  tryIt: true,
  responsePanel: true,
  codeSnippets: true,
  authBadges: true,
  corsBadges: true,
  limitsAndNotes: true,
  commandPalette: false,
  collectionsPage: true,
  statusPage: false,
  proxy: PROXY_READY,
  arabic: false,
  suggestApi: false,
};

export const VERIFIED_MIN_RUNS = 7;
export const STATUS_HISTORY_MAX_RUNS = 90;
export const SAMPLE_MAX_ITEMS = 3;
export const SAMPLE_MAX_BYTES = 20000;
export const SIDEBAR_GROUP_MIN = 9;

// Assistant feature flags
export const ASSISTANT_READY = true;
export const ASSISTANT_URL = "https://fetchly-assistant.kamalaboueid.workers.dev";
export const ASSISTANT_IMAGES_READY = false;
export const ASSISTANT_VOICE_READY = false;



