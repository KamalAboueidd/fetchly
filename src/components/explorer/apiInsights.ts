import type { ExplorerApiItem } from './types';

export interface FieldDoc {
  name: string;
  type: string;
  description: string;
}

export interface ApiInsight {
  whatItDoes: string;
  responseFormat: string;
  appIdeas: string[];
  keyFields: FieldDoc[];
  queryTips?: string[];
}

// Standalone specific overrides for high-profile APIs
const SPECIFIC_INSIGHTS: Record<string, ApiInsight> = {
  fakestoreapi: {
    whatItDoes:
      'Returns a realistic mock e-commerce database with 20 rich product records. Each product includes title, pricing, full markdown description, category tag, high-resolution product image URL, and customer review rating stats.',
    responseFormat: 'Array<Product> (20 items) or single Product object with nested rating { rate, count }',
    appIdeas: [
      'Complete e-commerce store with shopping cart and product details page (Next.js / React)',
      'Cross-platform Flutter mobile shopping catalog with hero image animations',
      'Faceted product filter UI with price range slider and category chips',
      'Portfolio mock store with Zustand / Redux Toolkit cart persistence',
    ],
    keyFields: [
      { name: 'id', type: 'number', description: 'Unique product identifier' },
      { name: 'title', type: 'string', description: 'Product headline title' },
      { name: 'price', type: 'number', description: 'Retail price in USD' },
      { name: 'description', type: 'string', description: 'Full item specification text' },
      { name: 'category', type: 'string', description: "Category slug (e.g. men's clothing, electronics, jewelery)" },
      { name: 'image', type: 'string (URL)', description: 'Direct CDN link to high-res product photo' },
      { name: 'rating', type: 'object', description: 'Aggregated reviews: { rate: number, count: number }' },
    ],
    queryTips: ['Change path to /products/1 for a single product', 'Append /categories for all category names', 'Append /category/electronics for category filtering', 'Add ?limit=5 to test pagination'],
  },
  dummyjson: {
    whatItDoes:
      'Comprehensive mock backend providing multiple full-featured datasets: 100+ products with image galleries, user profiles with avatars, auth tokens, blog posts, comments, recipes, and to-do lists.',
    responseFormat: 'Object containing { products: Array<Product>, total: number, skip: number, limit: number }',
    appIdeas: [
      'Full-stack admin dashboard with search, pagination, and data tables',
      'Mobile social feed with nested comments and user avatars',
      'Recipe discovery app with cook time and ingredient tags',
    ],
    keyFields: [
      { name: 'products', type: 'array', description: 'Array of detailed product objects' },
      { name: 'images', type: 'string[]', description: 'Array of high-resolution product gallery URLs' },
      { name: 'thumbnail', type: 'string (URL)', description: 'Square product thumbnail image' },
      { name: 'stock', type: 'number', description: 'Available warehouse inventory count' },
      { name: 'brand', type: 'string', description: 'Brand manufacturer name' },
      { name: 'rating', type: 'number', description: 'Average user star rating (1-5)' },
    ],
    queryTips: ['Add ?limit=10&skip=20 for server-side pagination', 'Use /products/search?q=phone for full-text search', 'Append /products/categories for full category list'],
  },
  'open-meteo': {
    whatItDoes:
      'High-resolution global numerical weather prediction API. Returns current atmospheric conditions, 7-day hourly temperature forecasts, wind speed, relative humidity, precipitation probability, and WMO weather condition codes without any API key requirement.',
    responseFormat: 'Object with elevation, utc_offset_seconds, current_weather object, and hourly time-series arrays',
    appIdeas: [
      'Interactive weather dashboard with 24-hour Recharts / Chart.js temperature curve',
      'Location-aware Flutter mobile weather app with dynamic animated backgrounds',
      'Agricultural precipitation monitor and frost warning notifier',
      'Travel itinerary planner with destination forecast comparisons',
    ],
    keyFields: [
      { name: 'temperature', type: 'number', description: 'Current ambient temperature in Celsius or Fahrenheit' },
      { name: 'windspeed', type: 'number', description: 'Wind speed in km/h or m/s' },
      { name: 'weathercode', type: 'number', description: 'WMO standard code (0=clear, 1-3=cloudy, 61=rain, etc.)' },
      { name: 'hourly.time', type: 'string[]', description: 'ISO 8601 hourly timestamps for next 7 days' },
      { name: 'hourly.temperature_2m', type: 'number[]', description: 'Array of 2-meter air temperature values' },
      { name: 'hourly.precipitation_probability', type: 'number[]', description: 'Forecast precipitation probability percentage (0-100%)' },
    ],
    queryTips: ['Edit latitude=30.04&longitude=31.23 to change target city (Cairo is 30.04, 31.23)', 'Add &daily=weathercode,temperature_2m_max,temperature_2m_min for daily highs/lows', 'Set &timezone=auto for local timestamp alignment'],
  },
  'open-meteo-elevation': {
    whatItDoes:
      'Provides high-precision digital elevation model (DEM) terrain data for any coordinates on Earth using 90m Copernicus and SRTM satellite radar topographical surveys.',
    responseFormat: 'Object containing elevation array matching input coordinates',
    appIdeas: [
      'Hiking and cycling route elevation profile generator',
      'Topographic map overlays with Leaflet / Mapbox',
      'Flight simulation terrain altitude verification tool',
    ],
    keyFields: [
      { name: 'elevation', type: 'number[]', description: 'Elevation in meters above sea level for requested coordinates' },
    ],
    queryTips: ['Comma-separate multiple latitudes & longitudes to get an elevation profile along a path'],
  },
  'open-meteo-geocoding': {
    whatItDoes:
      'Search engine for geographical locations worldwide. Resolves city and place names to geographic coordinates, administrative country/state info, population, and elevation.',
    responseFormat: 'Object containing { results: Array<LocationRecord> }',
    appIdeas: [
      'City search autocomplete dropdown input for weather apps',
      'Location picker modal with country flag display',
      'Address geocoding service for booking applications',
    ],
    keyFields: [
      { name: 'name', type: 'string', description: 'City or place name' },
      { name: 'latitude', type: 'number', description: 'Geographic latitude coordinate (-90 to 90)' },
      { name: 'longitude', type: 'number', description: 'Geographic longitude coordinate (-180 to 180)' },
      { name: 'country', type: 'string', description: 'Country name (e.g. Egypt, Germany)' },
      { name: 'country_code', type: 'string', description: 'ISO 3166-1 alpha-2 code (e.g. EG, DE)' },
      { name: 'population', type: 'number', description: 'Estimated resident population' },
    ],
    queryTips: ['Change name=Cairo to name=Alexandria or any city worldwide', 'Add &count=5 to limit suggestions count', 'Add &language=ar for Arabic place names'],
  },
  'nasa-apod': {
    whatItDoes:
      "NASA's Astronomy Picture of the Day. Delivers daily curated cosmic photography or space mission videos accompanied by expert astrophysics commentary authored by NASA astronomers.",
    responseFormat: 'Single Object containing date, title, explanation, HD image URL, copyright, and media_type',
    appIdeas: [
      'Daily astronomy wallpaper changer app (Electron / Desktop / Mobile)',
      'Cosmic exploration photo gallery with zoom and full-screen preview',
      'Daily space trivia widget for developer dashboards',
    ],
    keyFields: [
      { name: 'title', type: 'string', description: 'Title of cosmic photograph or observation' },
      { name: 'url', type: 'string (URL)', description: 'Web-optimized image or YouTube video embed URL' },
      { name: 'hdurl', type: 'string (URL)', description: 'Full uncompressed ultra-high resolution photograph URL' },
      { name: 'explanation', type: 'string', description: 'Detailed scientific explanation written by NASA staff' },
      { name: 'date', type: 'string', description: 'Publication date in YYYY-MM-DD format' },
      { name: 'media_type', type: 'string', description: '"image" or "video"' },
    ],
    queryTips: ['Add &date=2024-01-01 to view space photos from any historical date back to 1995', 'Add &count=5 for 5 random cosmic images from the archive'],
  },
  frankfurter: {
    whatItDoes:
      'Tracks foreign exchange benchmark rates published by the European Central Bank (ECB). Provides daily real-time spot rates, historical currency data, and conversion calculations across 30+ major fiat currencies.',
    responseFormat: 'Object with amount, base currency, date, and rates key-value dictionary',
    appIdeas: [
      'Multi-currency price converter for international checkouts',
      'Currency exchange rate fluctuation chart over 30 days',
      'Travel expense budgeting calculator with local conversion',
    ],
    keyFields: [
      { name: 'amount', type: 'number', description: 'Base currency amount converted (defaults to 1.0)' },
      { name: 'base', type: 'string', description: 'Base ISO 4217 currency code (e.g. EUR, USD, GBP)' },
      { name: 'date', type: 'string', description: 'ECB benchmark publication date (YYYY-MM-DD)' },
      { name: 'rates', type: 'object', description: 'Map of currency codes to conversion multipliers: { USD: 1.08, GBP: 0.85, ... }' },
    ],
    queryTips: ['Add ?from=USD to calculate rates based on USD', 'Add ?to=EUR,GBP to receive only specific target currencies', 'Change /latest to /2020-01-01 for historical rates'],
  },
  'github-rest': {
    whatItDoes:
      'GitHub official REST API endpoint for public repositories, users, release tags, commit histories, and open issues. Test endpoint queries GitHub octocat user profile and repository metadata.',
    responseFormat: 'Object with user profile metadata, public repo count, follower counts, and avatar URL',
    appIdeas: [
      'Developer portfolio GitHub activity widget with live repo stats',
      'Open source release update notifier',
      'Repository star count tracker badge',
    ],
    keyFields: [
      { name: 'login', type: 'string', description: 'GitHub username handle' },
      { name: 'avatar_url', type: 'string (URL)', description: 'Direct image link to user profile avatar' },
      { name: 'public_repos', type: 'number', description: 'Total public repository count' },
      { name: 'followers', type: 'number', description: 'Follower count' },
      { name: 'html_url', type: 'string (URL)', description: 'Web profile URL on github.com' },
    ],
    queryTips: ['Change /users/octocat to /users/YOUR_USERNAME to inspect your own public GitHub profile', 'Query /repos/owner/repo for repository details and star count'],
  },
  'dog-ceo': {
    whatItDoes:
      'Curates over 20,000 high-resolution images of domestic dog breeds. Provides random breed photos, master breed lists, and sub-breed image galleries.',
    responseFormat: 'Object { message: string | string[], status: "success" }',
    appIdeas: [
      'Breed identifier quiz app with photo guessing',
      'Pet adoption mock UI with random dog gallery cards',
      'Infinite scroll animal image showcase',
    ],
    keyFields: [
      { name: 'message', type: 'string (URL)', description: 'Direct HTTPS link to dog photo image file' },
      { name: 'status', type: 'string', description: 'Request status string ("success")' },
    ],
    queryTips: ['Use /breeds/image/random/3 to get 3 photos at once', 'Query /breed/hound/images for photos of specific breeds', 'Query /breeds/list/all for complete master breed index'],
  },
  pokeapi: {
    whatItDoes:
      'Comprehensive encyclopedia of Pokémon games: Pokémon monsters, abilities, types, sprite assets, battle stats, evolution chains, and move sets.',
    responseFormat: 'Object with name, id, height, weight, types array, stats array, and sprites image dictionary',
    appIdeas: [
      'Interactive Pokédex mobile app in Flutter with sprite animations',
      'Turn-based Pokémon battle simulator in React',
      'Type-effectiveness damage calculator tool',
    ],
    keyFields: [
      { name: 'name', type: 'string', description: 'Pokémon species name' },
      { name: 'id', type: 'number', description: 'National Pokédex numerical ID' },
      { name: 'sprites.front_default', type: 'string (URL)', description: 'Front-facing pixel art sprite PNG URL' },
      { name: 'types', type: 'array', description: 'Elemental types (Fire, Water, Grass, Electric, etc.)' },
      { name: 'stats', type: 'array', description: 'Base battle stats: HP, Attack, Defense, Speed, etc.' },
    ],
    queryTips: ['Change /pokemon/ditto to /pokemon/pikachu or /pokemon/charizard', 'Query /type/fire for all fire-type monsters'],
  },
  aladhan: {
    whatItDoes:
      'Accurate astronomical Islamic prayer times calculated for any city or geographic coordinates. Returns Fajr, Sunrise, Dhuhr, Asr, Sunset, Maghrib, Isha, Imsak, and Midnight times with Hijri and Gregorian calendar metadata.',
    responseFormat: 'Object { code: 200, status: "OK", data: { timings: {...}, date: {...}, meta: {...} } }',
    appIdeas: [
      'Prayer Times & Athān mobile app in Flutter with countdown to next prayer',
      'Daily Islamic dashboard widget for desktop / web',
      'Hijri calendar event tracker with Ramadan & Eid schedules',
    ],
    keyFields: [
      { name: 'timings.Fajr', type: 'string', description: 'Fajr prayer time in 24h format (e.g. "05:02")' },
      { name: 'timings.Dhuhr', type: 'string', description: 'Dhuhr prayer time (e.g. "11:47")' },
      { name: 'timings.Asr', type: 'string', description: 'Asr prayer time (e.g. "14:48")' },
      { name: 'timings.Maghrib', type: 'string', description: 'Maghrib prayer time (e.g. "17:02")' },
      { name: 'timings.Isha', type: 'string', description: 'Isha prayer time (e.g. "18:22")' },
      { name: 'date.hijri', type: 'object', description: 'Islamic Hijri date: day, month name, and year' },
    ],
    queryTips: ['Change city=Cairo&country=Egypt to your local city', 'Add &method=5 for Egyptian General Authority of Survey calculation method', 'Query /v1/calendarByCity for full monthly prayer schedule'],
  },
  'alquran-cloud': {
    whatItDoes:
      'Complete Holy Quran digital text and multi-reciter audio repository. Returns Surahs, Ayahs, Arabic Uthmani calligraphy, English translations, and CDN audio recitation streaming links.',
    responseFormat: 'Object { code: 200, status: "OK", data: { ayahs: [...], englishName: string, ... } }',
    appIdeas: [
      'Full Quran reader web app with verse-by-verse audio sync',
      'Daily Ayah widget with English translation and tafseer',
      'Audio recitation player in Flutter with reciter selection',
    ],
    keyFields: [
      { name: 'text', type: 'string', description: 'Verse Arabic text in Uthmani script' },
      { name: 'numberInSurah', type: 'number', description: 'Ayah position within the Surah' },
      { name: 'juz', type: 'number', description: 'Juz section number (1-30)' },
      { name: 'englishName', type: 'string', description: 'Surah transliterated name (e.g. "Al-Faatiha")' },
    ],
    queryTips: ['Change /surah/1 to /surah/36 (Surah Ya-Sin) or any number 1-114', 'Append /en.asad to get Muhammad Asad English translation'],
  },
  'hacker-news': {
    whatItDoes:
      'Official Firebase REST API for Hacker News. Delivers real-time top stories, new submissions, Ask HN, Show HN, job listings, and nested comment trees.',
    responseFormat: 'Array of top story IDs: number[], or single item object with title, url, score, by, time',
    appIdeas: [
      'Minimalist Hacker News reader with dark mode and reading list',
      'Trending tech stories digest email or Discord webhook',
      'Tech industry sentiment and discussion monitoring dashboard',
    ],
    keyFields: [
      { name: 'title', type: 'string', description: 'Headline story title' },
      { name: 'url', type: 'string (URL)', description: 'External linked article URL' },
      { name: 'by', type: 'string', description: 'Submitting user handle' },
      { name: 'score', type: 'number', description: 'Total upvote score points' },
      { name: 'descendants', type: 'number', description: 'Total comment count' },
    ],
    queryTips: ['Query /v0/item/{id}.json to fetch story details for any ID returned from topstories', 'Query /v0/newstories.json for real-time latest submissions'],
  },
  'npm-registry': {
    whatItDoes:
      'Direct metadata endpoint for JavaScript packages hosted on npm. Returns versions, dependencies, license, author info, repository URL, and readme content.',
    responseFormat: 'Object with package metadata, dist-tags, versions dictionary, and maintainers',
    appIdeas: [
      'Dependency vulnerability and update checker CLI',
      'Package comparison tool (e.g. compare bundle sizes & dependencies)',
      'Developer profile showcasing published npm packages',
    ],
    keyFields: [
      { name: 'name', type: 'string', description: 'npm package name (e.g. "express", "zod")' },
      { name: 'description', type: 'string', description: 'Package overview description' },
      { name: 'dist-tags.latest', type: 'string', description: 'Currently published stable semantic version' },
      { name: 'license', type: 'string', description: 'Open source license identifier (e.g. MIT, Apache-2.0)' },
    ],
    queryTips: ['Replace /express with any npm package name like /react, /zod, or /astro'],
  },
};

// Generic fallback insights by category
export function getApiInsights(api: ExplorerApiItem): ApiInsight {
  const idLower = (api.id || '').toLowerCase();

  // 1. Check exact match in specific catalog
  if (SPECIFIC_INSIGHTS[idLower]) {
    return SPECIFIC_INSIGHTS[idLower];
  }

  const cat = (api.category || '').toLowerCase();

  if (cat.includes('weather')) {
    return {
      whatItDoes:
        api.note ||
        'Delivers real-time atmospheric measurements, hourly forecasts, ambient temperatures, and meteorological condition codes.',
      responseFormat: 'Object with current conditions and forecast time-series data',
      appIdeas: [
        'Weather forecast dashboard in React / Next.js',
        'Location-based weather card in Flutter mobile app',
        'Dynamic website background changing with weather conditions',
      ],
      keyFields: [
        { name: 'temperature', type: 'number', description: 'Current temperature value' },
        { name: 'windspeed', type: 'number', description: 'Wind velocity measurement' },
        { name: 'weathercode', type: 'number', description: 'WMO standard weather condition code' },
        { name: 'hourly', type: 'object', description: 'Hourly forecast time-series' },
      ],
      queryTips: ['Check latitude and longitude parameters to adjust forecast location'],
    };
  }

  if (cat.includes('crypto')) {
    return {
      whatItDoes:
        api.note ||
        'Real-time cryptocurrency ticker prices, 24h market trade volumes, order book snapshots, and currency exchange rates.',
      responseFormat: 'Object or Array of market quote records with 24-hour pricing stats',
      appIdeas: [
        'Crypto portfolio tracker with live charts (Recharts / TradingView)',
        'Price alert notification tool or Discord webhook',
        'Trading pair fee and conversion calculator',
      ],
      keyFields: [
        { name: 'price', type: 'number | string', description: 'Current trading price' },
        { name: 'symbol', type: 'string', description: 'Cryptocurrency ticker symbol (e.g. BTC, ETH)' },
        { name: 'volume_24h', type: 'number', description: '24-hour total trading volume' },
        { name: 'change_24h', type: 'number', description: '24-hour percentage price change' },
      ],
      queryTips: ['Pass symbols or currency parameters to query different trading pairs'],
    };
  }

  if (cat.includes('finance')) {
    return {
      whatItDoes:
        api.note ||
        'Official foreign exchange benchmark rates, currency conversion calculations, and historical currency benchmark data.',
      responseFormat: 'Object with base currency, date, and currency exchange rate dictionary',
      appIdeas: [
        'Multi-currency checkout converter for global e-commerce',
        'Personal finance expenses tracking app with foreign spend conversion',
        'Forex rate fluctuation monitor with sparkline charts',
      ],
      keyFields: [
        { name: 'rates', type: 'object', description: 'Currency exchange rate mapping' },
        { name: 'base', type: 'string', description: 'Base reference currency code' },
        { name: 'date', type: 'string', description: 'Benchmark calculation date' },
      ],
      queryTips: ['Use base/from parameters to specify your reference currency'],
    };
  }

  if (cat.includes('maps') || cat.includes('geo') || cat.includes('location')) {
    return {
      whatItDoes:
        api.note ||
        'Geocoding address lookups, reverse coordinates to city names, elevation profiles, postal codes, and geographic boundaries.',
      responseFormat: 'Object or Array of geographic records with coordinates and administrative hierarchy',
      appIdeas: [
        'Store locator with interactive map integration (Leaflet / Mapbox)',
        'Address autocomplete input for checkout and delivery forms',
        'Delivery distance, routing, and transit time estimator',
      ],
      keyFields: [
        { name: 'latitude', type: 'number', description: 'North-South coordinate (-90 to 90)' },
        { name: 'longitude', type: 'number', description: 'East-West coordinate (-180 to 180)' },
        { name: 'city', type: 'string', description: 'Municipality or city name' },
        { name: 'country', type: 'string', description: 'Country name or ISO country code' },
      ],
      queryTips: ['Tweak coordinates or search query string to test different geographic areas'],
    };
  }

  if (cat.includes('mock') || idLower.includes('fake') || idLower.includes('dummy')) {
    return {
      whatItDoes:
        api.note ||
        'Rich mock database providing realistic JSON payloads for frontend prototyping: products with images, user accounts, posts, and comments.',
      responseFormat: 'Array<Item> or paginated Object with items collection and total count',
      appIdeas: [
        'Complete frontend prototype store with shopping cart and filters',
        'Data table showcase with sorting, searching, and pagination',
        'Cross-platform Flutter mobile catalog with hero transitions',
      ],
      keyFields: [
        { name: 'id', type: 'number | string', description: 'Item unique identifier' },
        { name: 'title', type: 'string', description: 'Primary headline or item name' },
        { name: 'image', type: 'string (URL)', description: 'Direct image link to visual asset' },
        { name: 'price', type: 'number', description: 'Price or numerical metric' },
      ],
      queryTips: ['Use limit and offset parameters to test pagination handling in your UI'],
    };
  }

  if (cat.includes('images') || cat.includes('media')) {
    return {
      whatItDoes:
        api.note ||
        'Provides curated royalty-free photography, artwork, icons, or visual assets with high-resolution direct CDN image links.',
      responseFormat: 'Object or Array of photo items with URLs, photographer attribution, and dimensions',
      appIdeas: [
        'Dynamic wallpaper and visual gallery app',
        'Unsplash / Pixabay style stock photography search UI',
        'Blog featured image picker integration',
      ],
      keyFields: [
        { name: 'url', type: 'string (URL)', description: 'Direct CDN link to high-resolution photo file' },
        { name: 'width', type: 'number', description: 'Pixel width dimension' },
        { name: 'height', type: 'number', description: 'Pixel height dimension' },
        { name: 'author', type: 'string | object', description: 'Photographer credit and attribution profile' },
      ],
      queryTips: ['Search by keyword or adjust dimensions parameters if supported'],
    };
  }

  if (cat.includes('arabic') || cat.includes('islamic')) {
    return {
      whatItDoes:
        api.note ||
        'Islamic religious and cultural calculation tools: prayer times, Quranic texts, Hadith collections, and Hijri calendar conversions.',
      responseFormat: 'Object with prayer timings, Hijri date, or religious text verses',
      appIdeas: [
        'Prayer times and Athān mobile app in Flutter with notifications',
        'Islamic calendar and Ramadan schedule widget',
        'Holy Quran reader with audio streaming and translation',
      ],
      keyFields: [
        { name: 'timings', type: 'object', description: 'Prayer times mapping (Fajr, Dhuhr, Asr, Maghrib, Isha)' },
        { name: 'date', type: 'object', description: 'Gregorian and Hijri date specifications' },
        { name: 'text', type: 'string', description: 'Arabic scripture text' },
      ],
      queryTips: ['Specify city, country, or calculation method parameter for local prayer times'],
    };
  }

  if (cat.includes('dev tools') || cat.includes('network') || cat.includes('data')) {
    return {
      whatItDoes:
        api.note ||
        'Developer utilities including caller IP geolocation, package registry downloads, HTTP echo testing, and developer news feeds.',
      responseFormat: 'Structured JSON response with diagnostic parameters or package metadata',
      appIdeas: [
        'Developer profile stats card or badge',
        'IP diagnostic, VPN detection, and geolocation lookup tool',
        'Package dependency download tracker with sparklines',
      ],
      keyFields: [
        { name: 'ip', type: 'string', description: 'Client IP address' },
        { name: 'status', type: 'string | number', description: 'Service status code' },
        { name: 'downloads', type: 'number', description: 'Package download count metric' },
      ],
      queryTips: ['Provide custom query parameters or target package names to inspect different data'],
    };
  }

  if (cat.includes('entertainment') || cat.includes('games') || cat.includes('anime')) {
    return {
      whatItDoes:
        api.note ||
        'Entertainment media database: anime series, video game catalogs, trivia questions, or character profiles.',
      responseFormat: 'Array or Object with media metadata, poster art URLs, ratings, and release dates',
      appIdeas: [
        'Anime watchlist and recommendation tracker',
        'Video game release discovery catalog with trailer links',
        'Multiplayer trivia quiz game with score leaderboard',
      ],
      keyFields: [
        { name: 'title', type: 'string', description: 'Game or series headline title' },
        { name: 'image', type: 'string (URL)', description: 'Poster or cover artwork URL' },
        { name: 'genre', type: 'string | string[]', description: 'Classification genre tags' },
        { name: 'score', type: 'number', description: 'User or critic rating score' },
      ],
      queryTips: ['Search by title or filter by genre/tag parameter in the endpoint URL'],
    };
  }

  // General fallback
  return {
    whatItDoes: api.note || 'Delivers structured, clean REST data ready for frontend consumption.',
    responseFormat: 'Standard JSON Object or Array of records',
    appIdeas: [
      'Interactive dashboard widget for personal portfolio',
      'Flutter / React mobile application prototype',
      'Automated background data pipeline or notification bot',
    ],
    keyFields: [
      { name: 'id', type: 'string | number', description: 'Record identifier' },
      { name: 'status', type: 'string', description: 'Response status state' },
    ],
    queryTips: ['Tweak URL query parameters above and click "Try it" to inspect live response'],
  };
}
