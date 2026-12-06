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

export interface ApiParameter {
  name: string;
  in: 'query' | 'path';
  type: string;
  required: boolean;
  defaultValue?: string;
  description: string;
  allowedValues?: string[];
}

export interface ApiInsight {
  whatItDoes: string;
  responseFormat: string;
  parameters: ApiParameter[];
  howToUse: string[];
  appIdeas: string[];
  keyFields: FieldDoc[];
  exampleQueries: ExampleQuery[];
}

// Standalone specific deep overrides for high-profile APIs
const SPECIFIC_INSIGHTS: Record<string, ApiInsight> = {
  dictionaryapi: {
    whatItDoes:
      'Free Dictionary API returns comprehensive grammatical definitions, phonetic pronunciations (IPA), audio MP3 recordings, parts of speech (noun, verb, adjective), example sentences, synonyms, and antonyms for any word.',
    responseFormat: 'Array<WordEntry> with phonetic, phonetics array, and meanings array with definitions and examples',
    parameters: [
      {
        name: 'language_code',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'en',
        description: 'Two-letter ISO language code for dictionary lookup (e.g. "en" for English).',
        allowedValues: ['en', 'es', 'fr', 'de', 'it', 'ru', 'ar'],
      },
      {
        name: 'word',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'hello',
        description: 'The target vocabulary word to look up in the lexicon (e.g. "developer", "science", "code").',
      },
    ],
    howToUse: [
      'Lookup a word: In the URL playground above, replace "hello" at the end of the path with any word, e.g. /entries/en/developer.',
      'Change language: Change "en" to another supported language code like "es" (Spanish) or "fr" (French).',
      'Parse audio pronunciation: From the response JSON, look under phonetics[0].audio for direct HTTPS MP3 link to play native pronunciation.',
      'Extract synonyms: Read meanings[0].definitions[0].synonyms to build a thesaurus feature.',
    ],
    appIdeas: [
      'Vocabulary learning & flashcard app with audio pronunciation in Flutter',
      'Browser extension: Double-click any word on a webpage to pop up its definition',
      'Word puzzle / Scrabble dictionary validator with part-of-speech tags',
    ],
    keyFields: [
      { name: 'word', type: 'string', description: 'The queried word' },
      { name: 'phonetic', type: 'string', description: 'Standard IPA phonetic pronunciation text (e.g. /həˈloʊ/)' },
      { name: 'phonetics.audio', type: 'string (URL)', description: 'Direct MP3 audio stream of native speaker pronunciation' },
      { name: 'meanings.partOfSpeech', type: 'string', description: 'Grammatical category: noun, verb, adjective, etc.' },
      { name: 'meanings.definitions', type: 'array', description: 'List of definitions with contextual usage examples' },
    ],
    exampleQueries: [
      { label: 'Define "developer"', query: 'https://api.dictionaryapi.dev/api/v2/entries/en/developer', description: 'Lookup developer in English' },
      { label: 'Define "science"', query: 'https://api.dictionaryapi.dev/api/v2/entries/en/science', description: 'Lookup science in English' },
      { label: 'Define "code"', query: 'https://api.dictionaryapi.dev/api/v2/entries/en/code', description: 'Lookup code in English' },
    ],
  },
  fakestoreapi: {
    whatItDoes:
      'Provides a realistic mock e-commerce database with 20 rich product records. Each product contains a product title, pricing, full markdown description, category tag, high-resolution product image URL hosted on a CDN, and customer review star ratings.',
    responseFormat: 'Array<Product> (20 items) or single Product object with nested rating { rate, count }',
    parameters: [
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '20',
        description: 'Maximum number of product items to return. Great for pagination or homepage carousels.',
        allowedValues: ['5', '10', '20'],
      },
      {
        name: 'sort',
        in: 'query',
        type: 'string',
        required: false,
        defaultValue: 'asc',
        description: 'Sort ordering by product ID. Use "desc" for reverse order.',
        allowedValues: ['asc', 'desc'],
      },
      {
        name: 'id',
        in: 'path',
        type: 'number',
        required: false,
        description: 'Single product ID (e.g. /products/1) for product detail pages.',
      },
      {
        name: 'category',
        in: 'path',
        type: 'string',
        required: false,
        description: 'Filter products by category path (e.g. /products/category/electronics).',
        allowedValues: ["electronics", "jewelery", "men's clothing", "women's clothing"],
      },
    ],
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
      { label: 'All Products (Limit 5)', query: 'https://fakestoreapi.com/products?limit=5', description: 'Fetch 5 items for pagination' },
      { label: 'Category: Electronics', query: 'https://fakestoreapi.com/products/category/electronics', description: 'Filter only electronics products' },
      { label: 'Single Product (ID: 1)', query: 'https://fakestoreapi.com/products/1', description: 'Single product details view' },
    ],
  },
  dummyjson: {
    whatItDoes:
      'Comprehensive mock backend providing multiple full-featured datasets: 100+ products with multiple image galleries, user profiles with avatars, authentication JWT tokens, blog posts, comments, recipes, and to-do lists.',
    responseFormat: 'Object containing { products: Array<Product>, total: number, skip: number, limit: number }',
    parameters: [
      {
        name: 'q',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Full-text search keyword across titles and descriptions (e.g. /products/search?q=phone).',
      },
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '30',
        description: 'Number of items returned per page for pagination.',
      },
      {
        name: 'skip',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '0',
        description: 'Number of items to skip (offset) for pagination.',
      },
      {
        name: 'select',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Comma-separated fields to return to reduce payload size (e.g. select=title,price).',
      },
    ],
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
    parameters: [
      {
        name: 'latitude',
        in: 'query',
        type: 'number',
        required: true,
        defaultValue: '30.04',
        description: 'Geographical WGS84 latitude coordinate in decimal degrees (-90 to 90).',
      },
      {
        name: 'longitude',
        in: 'query',
        type: 'number',
        required: true,
        defaultValue: '31.23',
        description: 'Geographical WGS84 longitude coordinate in decimal degrees (-180 to 180).',
      },
      {
        name: 'current_weather',
        in: 'query',
        type: 'boolean',
        required: false,
        defaultValue: 'true',
        description: 'Whether to include current real-time weather observations (temperature, windspeed, weathercode).',
      },
      {
        name: 'hourly',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Comma-separated hourly variables: temperature_2m, relativehumidity_2m, windspeed_10m, precipitation_probability.',
      },
      {
        name: 'daily',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Comma-separated daily variables: weathercode, temperature_2m_max, temperature_2m_min, sunrise, sunset.',
      },
      {
        name: 'timezone',
        in: 'query',
        type: 'string',
        required: false,
        defaultValue: 'auto',
        description: 'Timezone for timestamps alignment. Use "auto" to automatically resolve target location timezone.',
      },
    ],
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
    parameters: [
      {
        name: 'name',
        in: 'query',
        type: 'string',
        required: true,
        defaultValue: 'Cairo',
        description: 'City or place name to search worldwide (e.g. "Cairo", "Alexandria", "London").',
      },
      {
        name: 'count',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '10',
        description: 'Maximum number of location matches to return (1 to 100).',
      },
      {
        name: 'language',
        in: 'query',
        type: 'string',
        required: false,
        defaultValue: 'en',
        description: 'Language code for localized city and country names (e.g. "ar" for Arabic, "en" for English).',
        allowedValues: ['en', 'ar', 'de', 'fr', 'es'],
      },
    ],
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
  frankfurter: {
    whatItDoes:
      'Tracks foreign exchange benchmark rates published by the European Central Bank (ECB). Provides daily real-time spot rates, historical currency data, and conversion calculations across 30+ major fiat currencies.',
    responseFormat: 'Object with amount, base currency, date, and rates key-value dictionary',
    parameters: [
      {
        name: 'amount',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '1',
        description: 'Amount of base currency to convert into target currencies.',
      },
      {
        name: 'from',
        in: 'query',
        type: 'string',
        required: false,
        defaultValue: 'EUR',
        description: 'Base ISO 4217 currency code (e.g. "USD", "EUR", "GBP").',
        allowedValues: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'CHF', 'AUD'],
      },
      {
        name: 'to',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Comma-separated target currency codes to restrict response size (e.g. "USD,GBP,JPY").',
      },
      {
        name: 'date',
        in: 'path',
        type: 'string',
        required: false,
        defaultValue: 'latest',
        description: 'Benchmark date in YYYY-MM-DD format (replace /latest with e.g. /2024-01-15 for historical rates).',
      },
    ],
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
  aladhan: {
    whatItDoes:
      'Accurate astronomical Islamic prayer times calculated for any city or geographic coordinates. Returns Fajr, Sunrise, Dhuhr, Asr, Sunset, Maghrib, Isha, Imsak, and Midnight times with Hijri and Gregorian calendar metadata.',
    responseFormat: 'Object { code: 200, status: "OK", data: { timings: {...}, date: {...}, meta: {...} } }',
    parameters: [
      {
        name: 'city',
        in: 'query',
        type: 'string',
        required: true,
        defaultValue: 'Cairo',
        description: 'City name for calculation (e.g. "Cairo", "Alexandria", "Dubai").',
      },
      {
        name: 'country',
        in: 'query',
        type: 'string',
        required: true,
        defaultValue: 'Egypt',
        description: 'Country name or 2-letter country code (e.g. "Egypt" or "EG").',
      },
      {
        name: 'method',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '5',
        description: 'Calculation authority standard (5 = Egyptian General Authority of Survey, 4 = Umm Al-Qura, 3 = Muslim World League, 2 = ISNA).',
        allowedValues: ['5 (Egypt)', '4 (Makkah)', '3 (MWL)', '2 (ISNA)'],
      },
      {
        name: 'school',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '0',
        description: 'Juridical method for Asr prayer: 0 for Shafi / Hanbali / Maliki, 1 for Hanafi.',
        allowedValues: ['0 (Standard)', '1 (Hanafi)'],
      },
    ],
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
  'nasa-apod': {
    whatItDoes:
      "NASA's Astronomy Picture of the Day. Delivers daily curated cosmic photography or space mission videos accompanied by expert astrophysics commentary authored by NASA astronomers.",
    responseFormat: 'Single Object containing date, title, explanation, HD image URL, copyright, and media_type',
    parameters: [
      {
        name: 'api_key',
        in: 'query',
        type: 'string',
        required: true,
        defaultValue: 'DEMO_KEY',
        description: 'NASA API key. Defaults to "DEMO_KEY" (rate limit: 30 requests/hour).',
      },
      {
        name: 'date',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Date of the cosmic photo in YYYY-MM-DD format (available from 1995-06-16 to today).',
      },
      {
        name: 'count',
        in: 'query',
        type: 'number',
        required: false,
        description: 'If specified, returns N randomly chosen cosmic images from the archive.',
      },
      {
        name: 'thumbs',
        in: 'query',
        type: 'boolean',
        required: false,
        defaultValue: 'false',
        description: 'Return URL of video thumbnail if APOD is a YouTube video.',
      },
    ],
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
      { label: 'Apollo 11 50th Anniversary', query: 'https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&date=2019-07-20', description: 'Apollo 11 anniversary APOD' },
    ],
  },
  'github-rest': {
    whatItDoes:
      'GitHub official REST API endpoint for public repositories, users, release tags, commit histories, and open issues. Test endpoint queries GitHub octocat user profile and repository metadata.',
    responseFormat: 'Object with user profile metadata, public repo count, follower counts, and avatar URL',
    parameters: [
      {
        name: 'username',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'octocat',
        description: 'Target GitHub username handle (e.g. /users/{username}).',
      },
      {
        name: 'per_page',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '30',
        description: 'Number of items per page for lists (max 100).',
      },
      {
        name: 'page',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '1',
        description: 'Page index for pagination.',
      },
    ],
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
  'dog-ceo': {
    whatItDoes:
      'Curates over 20,000 high-resolution images of domestic dog breeds. Provides random breed photos, master breed lists, and sub-breed image galleries.',
    responseFormat: 'Object { message: string | string[], status: "success" }',
    parameters: [
      {
        name: 'breed',
        in: 'path',
        type: 'string',
        required: false,
        description: 'Breed name for specific breed queries (e.g. /breed/hound/images).',
        allowedValues: ['hound', 'retriever', 'husky', 'pug', 'bulldog'],
      },
      {
        name: 'count',
        in: 'path',
        type: 'number',
        required: false,
        defaultValue: '1',
        description: 'Number of random photos to return (e.g. /breeds/image/random/3).',
      },
    ],
    howToUse: [
      'Random photo: Keep default /breeds/image/random to fetch one random dog picture.',
      'Multiple photos: Change path to /breeds/image/random/3 to get 3 pictures at once.',
      'Specific breed: Change path to /breed/hound/images to get photos of only hounds.',
      'List all breeds: Change path to /breeds/list/all to get the master taxonomy index of all dog breeds.',
    ],
    appIdeas: [
      'Breed identifier quiz app with photo guessing',
      'Pet adoption mock UI with random dog gallery cards',
      'Infinite scroll animal image showcase',
    ],
    keyFields: [
      { name: 'message', type: 'string (URL)', description: 'Direct HTTPS link to dog photo image file' },
      { name: 'status', type: 'string', description: 'Request status string ("success")' },
    ],
    exampleQueries: [
      { label: 'Random Dog Image', query: 'https://dog.ceo/api/breeds/image/random', description: 'Single random dog photo' },
      { label: '3 Random Photos', query: 'https://dog.ceo/api/breeds/image/random/3', description: 'Array of 3 dog photos' },
    ],
  },
  pokeapi: {
    whatItDoes:
      'Comprehensive encyclopedia of Pokémon games: Pokémon monsters, abilities, types, sprite assets, battle stats, evolution chains, and move sets.',
    responseFormat: 'Object with name, id, height, weight, types array, stats array, and sprites image dictionary',
    parameters: [
      {
        name: 'name_or_id',
        in: 'path',
        type: 'string | number',
        required: true,
        defaultValue: 'ditto',
        description: 'National Pokédex numerical ID (e.g. 25) or lowercase Pokémon species name (e.g. "pikachu", "charizard").',
      },
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '20',
        description: 'Number of Pokémon to return when querying the master /pokemon list.',
      },
      {
        name: 'offset',
        in: 'query',
        type: 'number',
        required: false,
        defaultValue: '0',
        description: 'Offset index for list pagination.',
      },
    ],
    howToUse: [
      'Lookup monster: Change /pokemon/ditto in the URL to /pokemon/pikachu or /pokemon/charizard.',
      'Lookup by ID: Query /pokemon/25 to get Pikachu by National Dex number.',
      'Lookup types: Query /type/fire to get all fire-type monsters and damage relationships.',
    ],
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
    exampleQueries: [
      { label: 'Pikachu (ID: 25)', query: 'https://pokeapi.co/api/v2/pokemon/pikachu', description: 'Pikachu sprites & stats' },
      { label: 'Charizard (ID: 6)', query: 'https://pokeapi.co/api/v2/pokemon/charizard', description: 'Charizard sprites & stats' },
    ],
  },
  'alquran-cloud': {
    whatItDoes:
      'Complete Holy Quran digital text and multi-reciter audio repository. Returns Surahs, Ayahs, Arabic Uthmani calligraphy, English translations, and CDN audio recitation streaming links.',
    responseFormat: 'Object { code: 200, status: "OK", data: { ayahs: [...], englishName: string, ... } }',
    parameters: [
      {
        name: 'surahNumber',
        in: 'path',
        type: 'number',
        required: true,
        defaultValue: '1',
        description: 'Surah chapter number between 1 (Al-Fatihah) and 114 (An-Nas).',
      },
      {
        name: 'edition',
        in: 'path',
        type: 'string',
        required: false,
        defaultValue: 'quran-uthmani',
        description: 'Text or translation edition identifier (e.g. "en.asad" for English, "ar.alafasy" for audio).',
        allowedValues: ['quran-uthmani', 'en.asad', 'en.pickthall', 'ar.alafasy'],
      },
    ],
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
    parameters: [
      {
        name: 'id',
        in: 'path',
        type: 'number',
        required: false,
        description: 'Numerical ID of an item, story, or comment (e.g. /v0/item/{id}.json).',
      },
    ],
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
    parameters: [
      {
        name: 'package_name',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'express',
        description: 'npm package name to look up in the public npm registry (e.g. "react", "zod", "astro").',
      },
    ],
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

  // Extract real query parameters from api.test_url so every API documents its actual working parameters
  const extractUrlParams = (testUrl?: string | null): ApiParameter[] => {
    if (!testUrl) return [];
    try {
      const u = new URL(testUrl);
      const list: ApiParameter[] = [];
      u.searchParams.forEach((val, key) => {
        const isNum = val !== '' && !Number.isNaN(Number(val));
        const isBool = val === 'true' || val === 'false';
        list.push({
          name: key,
          in: 'query',
          type: isBool ? 'boolean' : isNum ? 'number' : 'string',
          required: false,
          defaultValue: val || undefined,
          description: `Query parameter "${key}" passed to ${api.name} (default sample: "${val}").`,
        });
      });
      return list;
    } catch {
      return [];
    }
  };

  const extractedParams = extractUrlParams(api.test_url);
  const mergeParams = (defaults: ApiParameter[]): ApiParameter[] => {
    // Prefer real verified query params from api.test_url so "+ Test in Playground" never injects invalid params
    if (extractedParams.length > 0) return extractedParams;
    return defaults;
  };

  if (cat.includes('weather')) {
    return {
      whatItDoes:
        api.note ||
        'Delivers real-time atmospheric measurements, hourly forecasts, ambient temperatures, and meteorological condition codes.',
      responseFormat: 'Object with current conditions and forecast time-series data',
      parameters: mergeParams([
        { name: 'latitude', in: 'query', type: 'number', required: true, defaultValue: '30.04', description: 'Geographic latitude coordinate (-90 to 90).' },
        { name: 'longitude', in: 'query', type: 'number', required: true, defaultValue: '31.23', description: 'Geographic longitude coordinate (-180 to 180).' },
        { name: 'current_weather', in: 'query', type: 'boolean', required: false, defaultValue: 'true', description: 'Include real-time weather observations.' },
        { name: 'units', in: 'query', type: 'string', required: false, defaultValue: 'metric', description: 'Measurement units (metric or imperial).' },
      ]),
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
      parameters: mergeParams([
        { name: 'symbol', in: 'query', type: 'string', required: false, defaultValue: 'BTC', description: 'Ticker symbol (e.g. BTC, ETH, SOL).' },
        { name: 'currency', in: 'query', type: 'string', required: false, defaultValue: 'USD', description: 'Target fiat currency quote.' },
      ]),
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
      parameters: mergeParams([
        { name: 'base', in: 'query', type: 'string', required: false, defaultValue: 'EUR', description: 'Base ISO currency code (e.g. USD, EUR).' },
        { name: 'symbols', in: 'query', type: 'string', required: false, description: 'Comma-separated target currencies (e.g. USD,GBP,JPY).' },
        { name: 'amount', in: 'query', type: 'number', required: false, defaultValue: '1', description: 'Amount to convert.' },
      ]),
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
      parameters: mergeParams([
        { name: 'q', in: 'query', type: 'string', required: false, defaultValue: 'Cairo', description: 'Free-form address or place name to search.' },
        { name: 'latitude', in: 'query', type: 'number', required: false, defaultValue: '30.04', description: 'Latitude coordinate for reverse geocoding.' },
        { name: 'longitude', in: 'query', type: 'number', required: false, defaultValue: '31.23', description: 'Longitude coordinate for reverse geocoding.' },
        { name: 'format', in: 'query', type: 'string', required: false, defaultValue: 'json', description: 'Output format (json).' },
      ]),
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
      parameters: mergeParams([
        { name: 'limit', in: 'query', type: 'number', required: false, defaultValue: '10', description: 'Number of items to return.' },
        { name: 'skip', in: 'query', type: 'number', required: false, defaultValue: '0', description: 'Number of items to skip (offset).' },
      ]),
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

  const rawDesc =
    api.description?.trim() ||
    api.note?.trim() ||
    `${api.name} provides structured ${api.category.toLowerCase()} data ready for direct integration.`;

  const authSummary =
    api.auth === 'none'
      ? 'It requires no API key or authentication token'
      : 'It requires an API key for authentication';
  const corsSummary = api.cors
    ? 'and supports browser CORS for direct frontend fetch() calls.'
    : 'and is best called from a backend server or via a CORS proxy in browser apps.';
  const limitSummary =
    api.free_limit && api.free_limit !== 'unverified'
      ? ` Free tier allowance: ${api.free_limit}.`
      : '';

  const baseDescription = `${rawDesc.replace(/\.+$/, '')}. Exposed as a ${api.method || 'GET'} JSON endpoint on ${api.host || 'its provider host'}, ${authSummary} ${corsSummary}${limitSummary}`;

  const defaultExamples: ExampleQuery[] = [];

  if (cat.includes('space') || cat.includes('astron')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'JSON Object or Array with astronomical telemetry, coordinates, or media links',
      parameters: mergeParams([{ name: 'date', in: 'query', type: 'string', required: false, description: 'Optional ISO date (YYYY-MM-DD) to query historical space data.' }]),
      howToUse: [
        'Run the default endpoint in the Playground to inspect live space or telemetry fields.',
        'Check timestamp or date fields to format UTC mission times in the user’s local timezone.',
        'Cache static planetary or catalog responses locally to minimize repeat requests.',
      ],
      appIdeas: [
        'Live Space & Astronomy dashboard with daily imagery',
        'Interactive ISS / satellite tracker map',
        'Educational solar system explorer for students',
      ],
      keyFields: [
        { name: 'title / name', type: 'string', description: 'Object, mission, or celestial body name' },
        { name: 'date / timestamp', type: 'string | number', description: 'Observation date or UTC timestamp' },
        { name: 'url / coordinates', type: 'string | object', description: 'Direct media link or orbital coordinates' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('animal') || cat.includes('pet')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'JSON Object containing media URLs, breed metadata, or random animal facts',
      parameters: mergeParams([]),
      howToUse: [
        'Send a GET request to fetch a random image URL or animal fact.',
        'Bind the returned image URL directly to an <img> tag or Flutter Image.network widget.',
        'Display loading skeletons while fetching new media on button click.',
      ],
      appIdeas: [
        'Random pet photo & fact generator widget',
        'Animal shelter adoption showcase prototype',
        'Children’s interactive wildlife learning cards',
      ],
      keyFields: [
        { name: 'url / image / message', type: 'string (URL)', description: 'Direct HTTPS image or GIF URL' },
        { name: 'fact / breed', type: 'string', description: 'Animal trivia or breed classification' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('anime') || cat.includes('manga')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'JSON Object or paginated Array with anime/character metadata, synopsis, and cover artwork',
      parameters: mergeParams([{ name: 'q', in: 'query', type: 'string', required: false, description: 'Search keyword for anime title or character.' }]),
      howToUse: [
        'Query the default endpoint to inspect character, quote, or series fields.',
        'Add search or pagination parameters in the Query Parameters editor to filter results.',
        'Use returned image URLs and rating scores to build rich media cards.',
      ],
      appIdeas: [
        'Anime watchlist & seasonal tracker app',
        'Random anime quote & artwork generator',
        'Character search & trivia quiz game',
      ],
      keyFields: [
        { name: 'title / name', type: 'string', description: 'Series or character name' },
        { name: 'image / url', type: 'string (URL)', description: 'Cover art or character illustration URL' },
        { name: 'synopsis / quote', type: 'string', description: 'Plot summary or character quote' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('book') || cat.includes('art') || cat.includes('culture')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'JSON Object or Array with works, authors, publication dates, and artwork/cover URLs',
      parameters: mergeParams([{ name: 'q', in: 'query', type: 'string', required: false, description: 'Search term for title, author, or collection.' }]),
      howToUse: [
        'Fetch the default endpoint to view work/artifact metadata and identifiers.',
        'Use cover or artwork URLs to render high-resolution gallery cards.',
        'Paginate large museum or library catalogs using limit/page parameters.',
      ],
      appIdeas: [
        'Digital reading list & ISBN book lookup app',
        'Virtual museum gallery & daily art showcase',
        'Literature quote and poetry explorer',
      ],
      keyFields: [
        { name: 'title', type: 'string', description: 'Book or artwork title' },
        { name: 'author / artist', type: 'string', description: 'Creator or author name' },
        { name: 'image / cover_url', type: 'string (URL)', description: 'Thumbnail or high-res image URL' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('food') || cat.includes('drink') || cat.includes('recipe')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'JSON Object or Array with recipes, ingredients, instructions, and dish images',
      parameters: mergeParams([{ name: 's', in: 'query', type: 'string', required: false, description: 'Search query for meal, drink, or ingredient name.' }]),
      howToUse: [
        'Send a GET request to inspect ingredient lists, measurements, and preparation steps.',
        'Render dish thumbnails alongside dietary tags or category badges.',
        'Combine with search queries to build an instant recipe finder.',
      ],
      appIdeas: [
        'Meal planner & grocery list generator',
        'Random dinner / cocktail suggestion app',
        'Nutrition & ingredient search companion',
      ],
      keyFields: [
        { name: 'name / title', type: 'string', description: 'Recipe or drink name' },
        { name: 'ingredients', type: 'array', description: 'List of required ingredients and measures' },
        { name: 'image / thumb', type: 'string (URL)', description: 'Prepared dish photo URL' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('game') || cat.includes('entertainment') || cat.includes('music')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'JSON Object or Array containing media metadata, trivia/game records, categories, and direct asset links',
      parameters: mergeParams([{ name: 'limit', in: 'query', type: 'number', required: false, description: 'Optional limit controlling how many records are returned per request.' }]),
      howToUse: [
        'Inspect the live payload: Click Send Live Request in the Playground to examine the exact JSON keys and nested arrays returned by this endpoint.',
        'Customize query filters: Adjust the Query Parameters table (such as amount, limit, category, or search terms) to tailor the dataset to your UI.',
        'Sanitize & decode strings: Some entertainment and trivia APIs return HTML entities (like &quot; or &#039;) — decode them before rendering in React or Flutter.',
        'Preload & handle errors: Check res.ok before parsing JSON and prefetch the next record in the background for instant user transitions.',
      ],
      appIdeas: [
        'Interactive trivia quiz, party game, or daily challenge web app',
        'Gaming catalog, leaderboard, and release tracker dashboard',
        'Music discovery player or daily quote / media showcase widget',
        'Mobile entertainment companion built with React Native or Flutter',
      ],
      keyFields: [
        { name: 'id / title', type: 'string | number', description: 'Unique record identifier or primary headline' },
        { name: 'category / genre', type: 'string', description: 'Topic, difficulty, or genre classification tag' },
        { name: 'results / data', type: 'array | object', description: 'Main list or object containing the returned items' },
        { name: 'url / media', type: 'string', description: 'Related link, artwork thumbnail, or audio/video preview URL' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('dev') || cat.includes('network') || cat.includes('security') || cat.includes('ai')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'Structured JSON Object with technical diagnostics, package metadata, or inference results',
      parameters: mergeParams([]),
      howToUse: [
        'Inspect the default URL and query parameters in the Playground.',
        'Handle HTTP 4xx/429 responses gracefully with clear error messages and retry backoff.',
        'Use the generated TypeScript or Zod models tab to validate incoming payloads safely.',
      ],
      appIdeas: [
        'Developer utility CLI or browser extension',
        'IP / DNS / security lookup dashboard',
        'Package health and release monitor widget',
      ],
      keyFields: [
        { name: 'status / valid', type: 'string | boolean', description: 'Verification or execution status' },
        { name: 'data / result', type: 'object | array', description: 'Primary diagnostic or tool output' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  if (cat.includes('science') || cat.includes('language') || cat.includes('time') || cat.includes('islamic') || cat.includes('news')) {
    return {
      whatItDoes: baseDescription,
      responseFormat: 'Structured JSON Object or Array with domain records, timestamps, and localized metadata',
      parameters: mergeParams([]),
      howToUse: [
        'Click Send Live Request in the Playground to inspect the live JSON schema.',
        'Use the Query Parameters table to customize filters, dates, or search terms.',
        'Copy the generated JS, Python, or Flutter snippet directly into your codebase.',
      ],
      appIdeas: [
        'Educational reference app or study flashcard tool',
        'Daily digest / live feed widget for dashboards',
        'Localized utility app (prayer times, timezone converter, or dictionary)',
      ],
      keyFields: [
        { name: 'id / name', type: 'string | number', description: 'Primary record identifier or title' },
        { name: 'data / items', type: 'object | array', description: 'Returned dataset payload' },
      ],
      exampleQueries: defaultExamples,
    };
  }

  // General enriched fallback using real API description and extracted URL params
  return {
    whatItDoes: baseDescription,
    responseFormat: 'Standard JSON Object or Array of structured records',
    parameters: mergeParams([
      { name: 'format', in: 'query', type: 'string', required: false, defaultValue: 'json', description: 'Output response encoding format.' },
    ]),
    howToUse: [
      'Inspect endpoint & parameters: Review the endpoint URL and any pre-filled Query Parameters in the Playground.',
      'Send a live test request: Click Send Live Request to verify the live HTTP status code, latency, and exact JSON schema.',
      'Generate type-safe models: Open the Models tab after running to copy auto-generated TypeScript, Dart, or Zod schemas.',
      'Handle HTTP status codes: Always check res.ok and handle 4xx/429 rate-limit responses cleanly in production.',
    ],
    appIdeas: [
      'Interactive analytics or live data widget for a developer portfolio',
      'Cross-platform Flutter or React Native mobile prototype',
      'Automated background sync script or webhook notification service',
    ],
    keyFields: [
      { name: 'id', type: 'string | number', description: 'Primary record identifier' },
      { name: 'data / results', type: 'object | array', description: 'Returned dataset payload' },
      { name: 'status', type: 'string', description: 'Response or operation status state' },
    ],
    exampleQueries: defaultExamples,
  };
}
