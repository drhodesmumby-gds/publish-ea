import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const cssPath = path.join(__dirname, '../css/application.css');
assert(fs.existsSync(cssPath), 'application.css must exist');
const css = fs.readFileSync(cssPath, 'utf8');

assert(css.includes('.lgam-domain-link__content'), 'Must define .lgam-domain-link__content');
assert(css.includes('.lgam-domain-link__row--domain'), 'Must define .lgam-domain-link__row--domain');
assert(css.includes('.lgam-domain-link__row--component'), 'Must define .lgam-domain-link__row--component');
assert(css.includes('.lgam-domain-link__chevron'), 'Must define .lgam-domain-link__chevron');
assert(css.includes('.lgam-domain-link__arrow'), 'Must define .lgam-domain-link__arrow');

console.log('CSS selector verification passed!');
