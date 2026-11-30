// Makes the Open Graph / Twitter preview URLs absolute after `expo export`, because link previews
// (Slack, iMessage, X) ignore relative image URLs. Uses the Vercel production URL when it is set.
const fs = require('fs');
const path = require('path');

const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const file = path.join(__dirname, '..', 'dist', 'index.html');
if (!host) {
  console.log('postexport: no SITE_URL / VERCEL_* host set, leaving /og.png relative.');
  process.exit(0);
}
const origin = /^https?:\/\//.test(host) ? host.replace(/\/$/, '') : `https://${host}`;
const html = fs.readFileSync(file, 'utf8').replace(/(content=")\/og\.png(")/g, `$1${origin}/og.png$2`);
fs.writeFileSync(file, html);
console.log(`postexport: preview image set to ${origin}/og.png`);
