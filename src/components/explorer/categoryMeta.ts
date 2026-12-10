export const COLLECTION_DESCRIPTIONS: Record<string, string> = {
  booking: 'Maps, geocoding, weather forecasts, timezones, and travel scheduling endpoints.',
  portfolio: 'Developer profiles, GitHub/npm stats, mock datasets, and showcase utilities.',
  flutter: 'Mobile-ready JSON endpoints with zero-key access for Flutter & Dart apps.',
  ecommerce: 'Product catalogs, carts, currency exchange rates, QR codes, and store mocks.',
  'ai-chatbot': 'Knowledge bases, Wikipedia summaries, dictionaries, and AI/NLP datasets.',
};

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  'Dev Tools': 'Package registries (npm, PyPI, Crates, NuGet), GitHub REST, HTTP echo, badges & release lifecycles.',
  Weather: 'Live forecasts, air quality, marine waves, flood models, and climate telemetry.',
  Science: 'Scholarly papers (OpenAlex, Crossref), USGS earthquakes, carbon intensity & lab data.',
  Reference: 'Universities, public quotes, standards, and structured reference lookups.',
  Finance: 'Central bank FX rates, currency converters, gold prices, and treasury fiscal data.',
  Database: 'Open structured datasets, public registries, and queryable data endpoints.',
  'Mock Data': 'Placeholder users, posts, comments, albums, and JSON payloads for prototyping.',
  'Images & Media': 'Placeholder photography, avatars, and media asset streams.',
  Games: 'PokéAPI, D&D 5e SRD, Scryfall MTG, Yu-Gi-Oh!, game deals, and free-to-play catalogs.',
  Entertainment: 'TVMaze shows, cast schedules, Rick & Morty, and pop-culture datasets.',
  Anime: 'MyAnimeList (Jikan) rankings, anime search, and SFW artwork feeds.',
  Animals: 'Random dog/cat/fox photography, breed lists, and animal trivia.',
  Books: 'Open Library ISBN search, Gutendex public-domain ebooks, and author catalogs.',
  Language: 'English dictionaries, phonetics, synonyms, and Datamuse word-finding.',
  Data: 'World Bank macroeconomic indicators, name predictors, and open public datasets.',
  Network: 'Cloudflare/Google DNS-over-HTTPS, RDAP WHOIS, ASN/BGP routing & IP lookups.',
  Calendar: 'Public holidays, date calculations, and cultural calendar feeds.',
  Location: 'Postal code lookups, regional boundaries, and location identifiers.',
  'Maps & Geo': 'Geocoding (Photon, Open-Meteo), elevation, and OpenStreetMap coordinates.',
  Crypto: 'Live spot tickers (Binance, Coinbase, Kraken, CoinGecko) and Bitcoin mempool fees.',
  Time: 'IANA timezones, current local times, and sunrise/sunset solar calculations.',
  Space: 'SpaceX launches & rockets, ISS live position, and Launch Library schedules.',
  'Arabic & Islamic': 'Prayer times (AlAdhan), Hijri calendar, Quran surahs/reciters, and Arabic Wiki.',
  'Food & Drink': 'MealDB & CocktailDB recipes, Open Food Facts nutrition, and brewery lookups.',
  'AI & ML': 'Machine learning datasets, NLP utilities, and AI-ready knowledge APIs.',
  'Music & Audio': 'iTunes Search previews, MusicBrainz metadata, Lyrics.ovh, and radio streams.',
  'News & Media': 'Hacker News, DEV.to articles, Lobste.rs, and Spaceflight News feeds.',
  Security: 'OSV vulnerability advisories, CISA KEV catalog, and Shodan InternetDB IP checks.',
  Geography: 'REST Countries profiles, flags, capitals, currencies, and postal districts.',
  Design: 'Color palettes, harmonious schemes, DiceBear SVG avatars, and QR generators.',
  'E-Commerce': 'Fake store product catalogs, categories, carts, and barcode lookups.',
  Productivity: 'Todo items, task lists, and workflow prototyping endpoints.',
  'Search & AI': 'Instant search endpoints, knowledge graphs, and semantic discovery.',
  Knowledge: 'Wikipedia REST summaries, On This Day events, and encyclopedic feeds.',
  'Games & Fun': 'Chess.com, Lichess TV, Open Trivia DB, jokes, and activity suggestions.',
  'Art & Culture': 'The Met Museum, Art Institute of Chicago, and Cleveland Museum open collections.',
  Health: 'openFDA drug labels & recalls, ClinicalTrials.gov, NIH RxNorm, Open Food Facts, and wger workouts.',
  Sports: 'OpenF1 telemetry, MLB & NHL official stats, Chess.com leaderboards, and Lichess puzzles & live TV.',
  'Government & Open Data': 'World Bank indicators, US Treasury fiscal data, NHTSA recalls & VIN decoder, UK Police, and UK grid carbon.',
  'Academic & Research': 'OpenAlex papers & authors, Crossref DOIs, arXiv preprints, NIH PubMed, Zenodo, DataCite, and GBIF.',
  'Aviation & Transit': 'TfL Tube & BikePoints, CityBikes global bike-share, Swiss/Belgian rail, NOAA METAR airports, and ISS telemetry.',
  'Cloud & Status': 'Live operational status APIs for GitHub, Vercel, OpenAI, Anthropic, Supabase, Discord, npm, Groq, and more.',
};

export function getGroupDescription(kind: 'collection' | 'category', idOrName: string): string {
  if (kind === 'collection') {
    return COLLECTION_DESCRIPTIONS[idOrName] || 'Curated collection of public APIs for this project stack.';
  }
  return CATEGORY_DESCRIPTIONS[idOrName] || `Public APIs grouped under ${idOrName}.`;
}
