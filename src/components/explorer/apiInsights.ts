import type { ExplorerApiItem } from './types';

export interface FieldDoc {
  name: string;
  type: string;
  description: string;
}

export interface ExampleQuery {
  label: string;
  query: string;
  description: string;
}

export interface ApiInsight {
  whatItDoes: string;
  responseFormat: string;
  howToUse: string[];
  appIdeas: string[];
  keyFields: FieldDoc[];
  exampleQueries: ExampleQuery[];
}

// Standalone specific deep overrides for high-profile APIs
const SPECIFIC_INSIGHTS: Record<string, ApiInsight> = {
  fakestoreapi: {
    whatItDoes:
      'Provides a realistic mock e-commerce database with 20 rich product records. Each product contains a product title, pricing, full markdown description, category tag, high-resolution product image URL hosted on a CDN, and customer review star ratings.',
    responseFormat: 'Array<Product> (20 items) or single Product object with nested rating { rate, count }',
    howToUse: [
      'Fetch all products: Keep the default URL https://fakestoreapi.com/products to receive all 20 products.',
      'Filter by category: First query https://fakestoreapi.com/products/categories to see available categories ("electronics", "jewelery", "men\'s clothing", "women\'s clothing"), then query /products/category/electronics.',
      'Pagination / Limit: Add the query parameter limit=5 in the playground to test infinite scroll or pagination in your UI.',
      'Single product view: Change the path to /products/1 to fetch only the first product for a product details page.',
      'Sort order: Add sort=desc to receive products in reverse order.',
    ],
    appIdeas: [
      'Complete e-commerce store with shopping cart and product details page (Next.js / React)',
      'Cross-platform Flutter mobile shopping catalog with hero image animations',
      'Faceted product filter UI with price range slider and category chips',
      'Portfolio mock store with Zustand / Redux Toolkit cart persistence',
    ],
    keyFields: [
      { name: 'id', type: 'number', description: 'Unique product ID' },
      { name: 'title', type: 'string', description: 'Product headline title' },
      { name: 'price', type: 'number', description: 'Retail price in USD' },
      { name: 'description', type: 'string', description: 'Full item specification text' },
      { name: 'category', type: 'string', description: 'Category slug (e.g. electronics, jewelery)' },
      { name: 'image', type: 'string (URL)', description: 'Direct CDN link to high-res product photo' },
      { name: 'rating.rate', type: 'number', description: 'Average star rating (e.g. 3.9 out of 5)' },
      { name: 'rating.count', type: 'number', description: 'Total review count from customers' },
    ],
    exampleQueries: [
      { label: 'All Products (Limited to 5)', query: 'https://fakestoreapi.com/products?limit=5', description: 'Fetch 5 items for pagination' },
      { label: 'Category: Electronics', query: 'https://fakestoreapi.com/products/category/electronics', description: 'Filter only electronics products' },
      { label: 'Single Product (ID: 1)', query: 'https://fakestoreapi.com/products/1', description: 'Single product details view' },
    ],
  },
  dummyjson: {
    whatItDoes:
      'Comprehensive mock backend providing multiple full-featured datasets: 100+ products with multiple image galleries, user profiles with avatars, authentication JWT tokens, blog posts, comments, recipes, and to-do lists.',
    responseFormat: 'Object containing { products: Array<Product>, total: number, skip: number, limit: number }',
    howToUse: [
      'Search products: Use /products/search?q=phone in the playground to perform instant full-text search across titles and descriptions.',
      'Server-side pagination: Use limit=10&skip=20 to fetch page 3 of results. The total field informs you how many pages exist.',
      'Filter by category: Use /products/category/smartphones to filter by category slug.',
      'Access user dataset: Change /products to /users to inspect mock user accounts with avatars, addresses, and emails.',
    ],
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
    exampleQueries: [
      { label: 'Search "laptop"', query: 'https://dummyjson.com/products/search?q=laptop', description: 'Full text search for laptops' },
      { label: 'Pagination: 10 items', query: 'https://dummyjson.com/products?limit=10&skip=0', description: 'First page with 10 records' },
    ],
  },
  'open-meteo': {
    whatItDoes:
      'High-resolution global numerical weather prediction API. Returns current atmospheric conditions, 7-day hourly temperature forecasts, wind speed, relative humidity, precipitation probability, and WMO weather condition codes without any API key requirement.',
    responseFormat: 'Object with elevation, utc_offset_seconds, current_weather object, and hourly time-series arrays',
    howToUse: [
      'Set coordinates: In the Query Parameters table above, edit latitude=30.04 and longitude=31.23 to any target location (Cairo: 30.04, 31.23 | Alexandria: 31.20, 29.91).',
      'Current weather only: Keep current_weather=true to receive immediate real-time temperature, windspeed, and weathercode.',
      'Add hourly metrics: Add parameter hourly=temperature_2m,relativehumidity_2m,windspeed_10m to receive 168 hourly data points for charting.',
      'Add daily summary: Add daily=weathercode,temperature_2m_max,temperature_2m_min to receive 7-day high/low forecasts.',
      'Local timezone: Add timezone=auto so all timestamps match the requested location local time.',
    ],
    appIdeas: [
      'Interactive weather dashboard with 24-hour Recharts / Chart.js temperature curve',
      'Location-aware Flutter mobile weather app with dynamic animated backgrounds',
      'Agricultural precipitation monitor and frost warning notifier',
      'Travel itinerary planner with destination forecast comparisons',
    ],
    keyFields: [
      { name: 'temperature', type: 'number', description: 'Current ambient temperature in Celsius' },
      { name: 'windspeed', type: 'number', description: 'Current wind speed in km/h' },
      { name: 'weathercode', type: 'number', description: 'WMO standard code (0=clear sky, 1-3=cloudy, 61=rain, etc.)' },
      { name: 'hourly.time', type: 'string[]', description: 'ISO 8601 hourly timestamps for next 7 days' },
      { name: 'hourly.temperature_2m', type: 'number[]', description: 'Array of 2-meter air temperature values' },
      { name: 'hourly.precipitation_probability', type: 'number[]', description: 'Forecast precipitation probability percentage (0-100%)' },
    ],
    exampleQueries: [
      { label: 'Cairo Current Weather', query: 'https://api.open-meteo.com/v1/forecast?latitude=30.04&longitude=31.23&current_weather=true', description: 'Instant weather in Cairo, Egypt' },
      { label: 'Alexandria 7-Day Forecast', query: 'https://api.open-meteo.com/v1/forecast?latitude=31.20&longitude=29.91&daily=temperature_2m_max,temperature_2m_min&timezone=auto', description: 'Daily highs & lows for Alexandria' },
    ],
  },
  'open-meteo-geocoding': {
    whatItDoes:
      'Search engine for geographical locations worldwide. Resolves city and place names to geographic coordinates (latitude and longitude), administrative country/state info, population, and elevation.',
    responseFormat: 'Object containing { results: Array<LocationRecord> }',
    howToUse: [
      'Search by city name: In the Query Parameters table above, edit name=Cairo to any city worldwide (e.g. name=Alexandria, name=London, name=Tokyo) and click "Try It".',
      'Parse coordinates: From the results array, extract results[0].latitude and results[0].longitude.',
      'Chain with Weather: Take those exact coordinates and pass them into the Open-Meteo Weather endpoint (latitude & longitude) to build an address-to-weather feature!',
      'Limit results: Add parameter count=5 to limit the number of search suggestions.',
      'Language localization: Add parameter language=ar to receive Arabic city names and country names.',
    ],
    appIdeas: [
      'City search autocomplete dropdown input for weather apps',
      'Location picker modal with country flag display',
      'Address geocoding service for booking applications',
    ],
    keyFields: [
      { name: 'name', type: 'string', description: 'City or place name' },
      { name: 'latitude', type: 'number', description: 'Geographic latitude coordinate (-90 to 90)' },
      { name: 'longitude', type: 'number', description: 'Geographic longitude coordinate (-180 to 180)' },
      { name: 'country', type: 'string', description: 'Country name (e.g. Egypt, United Kingdom)' },
      { name: 'country_code', type: 'string', description: 'ISO 3166-1 alpha-2 code (e.g. EG, GB)' },
      { name: 'population', type: 'number', description: 'Estimated resident population' },
    ],
    exampleQueries: [
      { label: 'Search "Cairo"', query: 'https://geocoding-api.open-meteo.com/v1/search?name=Cairo&count=5', description: 'Resolve Cairo coordinates' },
      { label: 'Search "Alexandria" in Arabic', query: 'https://geocoding-api.open-meteo.com/v1/search?name=Alexandria&language=ar&count=3', description: 'Arabic localized result' },
    ],
  },
  'open-meteo-elevation': {
    whatItDoes:
      'Provides high-precision digital elevation model (DEM) terrain data for any coordinates on Earth using 90m Copernicus and SRTM satellite radar topographical surveys.',
    responseFormat: 'Object containing elevation array matching input coordinates',
    howToUse: [
      'Single coordinate: Pass latitude=30.04&longitude=31.23 to get the elevation above sea level in meters for that point.',
      'Route profile: Comma-separate coordinates (latitude=30.04,30.05,30.06&longitude=31.23,31.24,31.25) to receive an elevation curve along an entire hiking or driving route.',
    ],
    appIdeas: [
      'Hiking and cycling route elevation profile generator',
      'Topographic map overlays with Leaflet / Mapbox',
      'Flight simulation terrain altitude verification tool',
    ],
    keyFields: [
      { name: 'elevation', type: 'number[]', description: 'Elevation in meters above sea level for requested coordinates' },
    ],
    exampleQueries: [
      { label: 'Cairo Elevation', query: 'https://api.open-meteo.com/v1/elevation?latitude=30.04&longitude=31.23', description: 'Meters above sea level' },
    ],
  },
  'nasa-apod': {
    whatItDoes:
      "NASA's Astronomy Picture of the Day. Delivers daily curated cosmic photography or space mission videos accompanied by expert astrophysics commentary authored by NASA astronomers.",
    responseFormat: 'Single Object containing date, title, explanation, HD image URL, copyright, and media_type',
    howToUse: [
      'Today\'s picture: Send request to the default URL with api_key=DEMO_KEY.',
      'Historical cosmic photo: Add parameter date=2024-07-20 in the Query Parameters table to view NASA\'s photo on that exact day (archive spans from 1995 to today).',
      'Random gallery: Remove date and add count=5 to receive 5 random space photographs from NASA\'s archive.',
    ],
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
    exampleQueries: [
      { label: 'Today Space Photo', query: 'https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY', description: 'Today NASA APOD' },
      { label: 'Moon Landing Day', query: 'https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&date=2019-07-20', description: 'Apollo 11 50th anniversary APOD' },
    ],
  },
  frankfurter: {
    whatItDoes:
      'Tracks foreign exchange benchmark rates published by the European Central Bank (ECB). Provides daily real-time spot rates, historical currency data, and conversion calculations across 30+ major fiat currencies.',
    responseFormat: 'Object with amount, base currency, date, and rates key-value dictionary',
    howToUse: [
      'Default latest rates: Base currency defaults to EUR. Querying /latest returns conversion rates for USD, GBP, JPY, etc.',
      'Change base currency: Add from=USD in the Query Parameters table to calculate all exchange rates relative to USD.',
      'Convert specific amount: Add amount=100&from=USD&to=EUR to convert $100 into Euros directly.',
      'Historical rates: Replace /latest in the URL with a date like /2020-01-01 to view currency rates at that historical moment.',
    ],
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
    exampleQueries: [
      { label: 'Convert $100 USD to EUR & GBP', query: 'https://api.frankfurter.app/latest?amount=100&from=USD&to=EUR,GBP', description: 'Direct currency conversion' },
      { label: 'All Rates Base EUR', query: 'https://api.frankfurter.app/latest', description: 'Full ECB daily benchmark' },
    ],
  },
  'github-rest': {
    whatItDoes:
      'GitHub official REST API endpoint for public repositories, users, release tags, commit histories, and open issues. Test endpoint queries GitHub octocat user profile and repository metadata.',
    responseFormat: 'Object with user profile metadata, public repo count, follower counts, and avatar URL',
    howToUse: [
      'Query any developer: Change /users/octocat in the URL to /users/YOUR_GITHUB_USERNAME to test your own profile stats!',
      'Query a repository: Change path to /repos/owner/repo-name (e.g. /repos/facebook/react) to fetch stars, forks, and open issues.',
      'Query repo releases: Query /repos/owner/repo/releases to inspect latest release notes and download tags.',
    ],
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
    exampleQueries: [
      { label: 'GitHub Octocat Profile', query: 'https://api.github.com/users/octocat', description: 'Official octocat public stats' },
    ],
  },
  aladhan: {
    whatItDoes:
      'Accurate astronomical Islamic prayer times calculated for any city or geographic coordinates. Returns Fajr, Sunrise, Dhuhr, Asr, Sunset, Maghrib, Isha, Imsak, and Midnight times with Hijri and Gregorian calendar metadata.',
    responseFormat: 'Object { code: 200, status: "OK", data: { timings: {...}, date: {...}, meta: {...} } }',
    howToUse: [
      'Query by city: In the Query Parameters table, edit city=Cairo and country=Egypt to your local municipality.',
      'Calculation method: Add parameter method=5 to apply the Egyptian General Authority of Survey standard (or method=4 for Umm Al-Qura, Makkah).',
      'Monthly calendar: Change /timingsByCity to /calendarByCity?city=Cairo&country=Egypt&month=4&year=2026 to get the complete monthly schedule for Ramadan.',
      'Query by GPS: If your app uses GPS, call /v1/timings?latitude=30.04&longitude=31.23.',
    ],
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
    exampleQueries: [
      { label: 'Cairo Prayer Times (Egypt Method 5)', query: 'https://api.aladhan.com/v1/timingsByCity?city=Cairo&country=Egypt&method=5', description: 'Accurate Cairo prayer schedule' },
      { label: 'Alexandria Prayer Times', query: 'https://api.aladhan.com/v1/timingsByCity?city=Alexandria&country=Egypt&method=5', description: 'Alexandria prayer schedule' },
    ],
  },
  'alquran-cloud': {
    whatItDoes:
      'Complete Holy Quran digital text and multi-reciter audio repository. Returns Surahs, Ayahs, Arabic Uthmani calligraphy, English translations, and CDN audio recitation streaming links.',
    responseFormat: 'Object { code: 200, status: "OK", data: { ayahs: [...], englishName: string, ... } }',
    howToUse: [
      'Read Surah: Change /surah/1 in the URL to /surah/36 (Surah Ya-Sin) or any number 1-114 to fetch the complete chapter.',
      'Add English translation: Append /en.asad (e.g. /surah/1/en.asad) to receive Muhammad Asad English translation.',
      'Audio streaming: Query /surah/1/ar.alafasy to receive direct audio MP3 streaming links for Mishary Rashid Alafasy.',
      'Search in Quran: Query /search/peace/all/en for English search or /search/الله/all/ar for Arabic verse search.',
    ],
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
    exampleQueries: [
      { label: 'Surah Al-Mulk (Chapter 67)', query: 'https://api.alquran.cloud/v1/surah/67', description: 'Arabic Uthmani text' },
      { label: 'Surah Al-Fatihah with English Translation', query: 'https://api.alquran.cloud/v1/surah/1/en.asad', description: 'Arabic & English text' },
    ],
  },
  'hacker-news': {
    whatItDoes:
      'Official Firebase REST API for Hacker News. Delivers real-time top stories, new submissions, Ask HN, Show HN, job listings, and nested comment trees.',
    responseFormat: 'Array of top story IDs: number[], or single item object with title, url, score, by, time',
    howToUse: [
      'Get top stories: Default URL returns an array of up to 500 top story IDs ([3901234, 3901235, ...]).',
      'Get story details: Take the first ID and query https://hacker-news.firebaseio.com/v0/item/3901234.json to fetch title, author, upvote score, and link.',
      'Get latest submissions: Change /topstories.json to /newstories.json to track breaking submissions in real time.',
    ],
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
    exampleQueries: [
      { label: 'Top 500 Story IDs', query: 'https://hacker-news.firebaseio.com/v0/topstories.json', description: 'Real-time trending story IDs' },
      { label: 'Story Item Details', query: 'https://hacker-news.firebaseio.com/v0/item/8863.json', description: 'Detailed story item JSON' },
    ],
  },
  'npm-registry': {
    whatItDoes:
      'Direct metadata endpoint for JavaScript packages hosted on npm. Returns versions, dependencies, license, author info, repository URL, and readme content.',
    responseFormat: 'Object with package metadata, dist-tags, versions dictionary, and maintainers',
    howToUse: [
      'Query any npm package: Change the URL from /express to /react, /zod, /astro, or /tailwindcss to inspect package metadata.',
      'Check latest version: Read dist-tags.latest from the response JSON.',
      'Inspect dependencies: Check versions[latestVersion].dependencies to see direct package dependencies.',
    ],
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
    exampleQueries: [
      { label: 'Zod Package Info', query: 'https://registry.npmjs.org/zod', description: 'Zod package metadata' },
      { label: 'Express Package Info', query: 'https://registry.npmjs.org/express', description: 'Express package metadata' },
    ],
  },
};

// Generic fallback insights by category
export function getApiInsights(api: ExplorerApiItem): ApiInsight {
  const idLower = (api.id || '').toLowerCase();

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
      howToUse: [
        'Set location coordinates: Edit latitude and longitude in the Query Parameters table to target your city.',
        'Request weather metrics: Add hourly or daily parameters to receive temperature, humidity, or precipitation data.',
        'Parse condition codes: Map weathercode numbers to weather icons (sunny, cloudy, rain, snow).',
      ],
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
      exampleQueries: [],
    };
  }

  if (cat.includes('crypto')) {
    return {
      whatItDoes:
        api.note ||
        'Real-time cryptocurrency ticker prices, 24h market trade volumes, order book snapshots, and currency exchange rates.',
      responseFormat: 'Object or Array of market quote records with 24-hour pricing stats',
      howToUse: [
        'Filter trading pairs: Pass symbol (e.g. BTC, ETH, SOL) in the query parameters to inspect specific assets.',
        'Compare against fiat: Pass currency (e.g. USD, EUR) to calculate real-world exchange values.',
        'Track 24h trend: Compare current price against change_24h to display green/red badges in your UI.',
      ],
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
      exampleQueries: [],
    };
  }

  if (cat.includes('finance')) {
    return {
      whatItDoes:
        api.note ||
        'Official foreign exchange benchmark rates, currency conversion calculations, and historical currency benchmark data.',
      responseFormat: 'Object with base currency, date, and currency exchange rate dictionary',
      howToUse: [
        'Set base currency: Pass from or base parameter (e.g. USD, EUR, GBP) to set the conversion reference.',
        'Target currencies: Pass to or symbols parameter to filter only currencies needed for your checkout.',
        'Multiply amount: Multiply user input by rates[CURRENCY] to calculate converted pricing on the fly.',
      ],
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
      exampleQueries: [],
    };
  }

  if (cat.includes('maps') || cat.includes('geo') || cat.includes('location')) {
    return {
      whatItDoes:
        api.note ||
        'Geocoding address lookups, reverse coordinates to city names, elevation profiles, postal codes, and geographic boundaries.',
      responseFormat: 'Object or Array of geographic records with coordinates and administrative hierarchy',
      howToUse: [
        'Search city or address: Pass name or q parameter in the Query Parameters table and click "Try It".',
        'Extract coordinates: Capture latitude and longitude from the response for mapping or weather.',
        'Display country info: Use country and country_code for flag icons or localization.',
      ],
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
      exampleQueries: [],
    };
  }

  if (cat.includes('mock') || idLower.includes('fake') || idLower.includes('dummy')) {
    return {
      whatItDoes:
        api.note ||
        'Rich mock database providing realistic JSON payloads for frontend prototyping: products with images, user accounts, posts, and comments.',
      responseFormat: 'Array<Item> or paginated Object with items collection and total count',
      howToUse: [
        'Fetch collection: Send GET request to receive array of mock items for catalog prototyping.',
        'Paginate: Pass limit and skip/offset query parameters to test pagination controls.',
        'Single item: Append ID (e.g. /1) to the path to test detail page routing.',
      ],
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
      exampleQueries: [],
    };
  }

  // General fallback
  return {
    whatItDoes: api.note || 'Delivers structured, clean REST data ready for frontend consumption.',
    responseFormat: 'Standard JSON Object or Array of records',
    howToUse: [
      'Inspect endpoint URL: Review the URL structure in the playground input above.',
      'Customize parameters: Add or adjust query parameters in the table to test specific filters.',
      'Click "Try it": Execute a live request to inspect status code, latency, and returned JSON payload.',
    ],
    appIdeas: [
      'Interactive dashboard widget for personal portfolio',
      'Flutter / React mobile application prototype',
      'Automated background data pipeline or notification bot',
    ],
    keyFields: [
      { name: 'id', type: 'string | number', description: 'Record identifier' },
      { name: 'status', type: 'string', description: 'Response status state' },
    ],
    exampleQueries: [],
  };
}
