import fs from 'node:fs';
import path from 'node:path';

const catalogPath = path.resolve(process.cwd(), 'src/data/fetchly-apis.json');
const raw = fs.readFileSync(catalogPath, 'utf8');
const apis = JSON.parse(raw);

let errors = 0;
let checked = 0;

console.log(`Checking ${apis.length} APIs for valid docs & key_signup_url links...`);

for (const api of apis) {
  // Check docs
  if (api.docs !== null && api.docs !== undefined) {
    checked++;
    try {
      const url = new URL(api.docs);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        console.error(`[FAIL] ${api.id} field docs has invalid protocol: ${api.docs}`);
        errors++;
      }
    } catch (e) {
      console.error(`[FAIL] ${api.id} field docs is not a valid URL: ${api.docs} (${e.message})`);
      errors++;
    }
  }

  // Check key_signup_url
  if (api.key_signup_url !== null && api.key_signup_url !== undefined) {
    checked++;
    try {
      const url = new URL(api.key_signup_url);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        console.error(`[FAIL] ${api.id} field key_signup_url has invalid protocol: ${api.key_signup_url}`);
        errors++;
      }
    } catch (e) {
      console.error(`[FAIL] ${api.id} field key_signup_url is not a valid URL: ${api.key_signup_url} (${e.message})`);
      errors++;
    }
  }
}

console.log(`Validated ${checked} external links across ${apis.length} entries.`);
if (errors > 0) {
  console.error(`Found ${errors} invalid external links.`);
  process.exit(1);
} else {
  console.log(`All external links are valid HTTP/HTTPS URLs.`);
  process.exit(0);
}

