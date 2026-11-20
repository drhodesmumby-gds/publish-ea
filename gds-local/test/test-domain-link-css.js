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
assert(css.includes('.lgam-domain-link--clamp'), 'Must define .lgam-domain-link--clamp');
assert(css.includes('.dm-chip-grid-2col'), 'Must define .dm-chip-grid-2col');
assert(css.includes('.lgam-domain-link--contextual'), 'Must define .lgam-domain-link--contextual');
assert(css.includes('.lgam-layer-card'), 'Must define .lgam-layer-card');
assert(css.includes('.lgam-layer-card__header'), 'Must define .lgam-layer-card__header');
assert(css.includes('.lgam-layer-card__body'), 'Must define .lgam-layer-card__body');
[
  'public-channels',
  'council-interfaces',
  'capabilities',
  'business-areas',
  'corporate-areas',
  'foundational-technology',
  'integration',
  'security',
  'data',
].forEach((layer) => {
  assert(css.includes(`.lgam-layer-card--${layer}`), `Must define .lgam-layer-card--${layer}`);
  assert(css.includes(`.lgam-domain-card--${layer}`), `Must define .lgam-domain-card--${layer}`);
});

// Shared geometry & typography tokens
[
  '--lgam-rail-std:',
  '--lgam-rail-sm:',
  '--lgam-rail-inline:',
  '--lgam-font-std:',
  '--lgam-font-sm:',
  '--lgam-radius:',
].forEach((token) => {
  assert(css.includes(token), `Must define shared token ${token}`);
});

// Ensure .lgam-domain-link--clamp does not reset border-color with shorthand `border: 2px solid !important`
const clampMatch = css.match(/\.lgam-domain-link--clamp\s*\{[^}]*\}/);
assert(clampMatch, 'Must contain .lgam-domain-link--clamp rule');
assert(!/border:\s*2px\s+solid\s*!important/.test(clampMatch[0]), '.lgam-domain-link--clamp must not use shorthand border: 2px solid !important');
assert(clampMatch[0].includes('border-width: 2px !important'), '.lgam-domain-link--clamp must set border-width: 2px !important');

// Promoted .lgam-domain-card
assert(css.includes('.lgam-domain-card'), 'Must define .lgam-domain-card');
assert(css.includes('.lgam-domain-card--contextual'), 'Must define .lgam-domain-card--contextual');
assert(css.includes('.lgam-domain-card__details'), 'Must define .lgam-domain-card__details');
assert(css.includes('.lgam-domain-card__definition'), 'Must define .lgam-domain-card__definition');
assert(css.includes('.lgam-domain-card--static'), 'Must define .lgam-domain-card--static');

// Promoted .lgam-constraint-link
assert(css.includes('.lgam-constraint-link'), 'Must define .lgam-constraint-link');
assert(css.includes('.lgam-constraint-link--sm'), 'Must define .lgam-constraint-link--sm');
[
  'legislation',
  'time-requirement',
  'timeRequirement',
  'data-standard',
  'dataStandard',
  'rule-schedule',
  'ruleSchedule',
  'governance',
  'operationalConstraint',
].forEach((mod) => {
  assert(css.includes(`.lgam-constraint-link--${mod}`), `Must define .lgam-constraint-link--${mod}`);
});

// Promoted .lgam-entity-link
assert(css.includes('.lgam-entity-link'), 'Must define .lgam-entity-link');
assert(css.includes('.lgam-entity-link--sm'), 'Must define .lgam-entity-link--sm');
assert(css.includes('.lgam-entity-link--inline'), 'Must define .lgam-entity-link--inline');
[
  'function',
  'lac',
  'ltc',
  'platform',
  'service',
  'exchange',
  'actor',
].forEach((mod) => {
  assert(css.includes(`.lgam-entity-link--${mod}`), `Must define .lgam-entity-link--${mod}`);
});

console.log('CSS selector verification passed!');
