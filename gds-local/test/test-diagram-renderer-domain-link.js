import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rendererPath = path.join(__dirname, '../js/diagram-renderer.js');
assert.ok(fs.existsSync(rendererPath), 'diagram-renderer.js must exist');
const rendererCode = fs.readFileSync(rendererPath, 'utf8');

const sandbox = { window: {}, console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(rendererCode, sandbox);

const DiagramRenderer = sandbox.DiagramRenderer;
assert.ok(DiagramRenderer, 'DiagramRenderer constructor must be defined');

const renderer = new DiagramRenderer({});

console.log('=== Suite 1: Single-line path (only layer and domain) ===');
{
  const comp = {
    id: 'test-single',
    label: 'Test Single',
    containers: ['CONT1'],
    type: 'domain',
    lgam: {
      layer: 'Foundational Technology',
      domain: 'Hosting Infrastructure'
    }
  };
  const html = renderer.generateOnePanel(
    { containers: [{ id: 'CONT1', label: 'Container 1' }] },
    comp,
    { id: 'CONT1', label: 'Container 1' },
    0,
    comp.id
  );

  assert.ok(html.includes('lgam-domain-link--clamp'), 'Should include lgam-domain-link--clamp');
  assert.ok(html.includes('lgam-domain-link--foundational-technology'), 'Should contain layer css class');
  assert.ok(html.includes('<span class="lgam-domain-link__layer">Technology</span>'), 'Should render short layer name');
  assert.ok(html.includes('<span class="lgam-domain-link__domain">Hosting Infrastructure</span>'), 'Should render single-line domain element');
  assert.ok(html.includes('href="../../../../index.html#foundational-technology"'), 'Should default anchor to layer anchor');
  assert.strictEqual(html.includes('lgam-domain-link__content'), false, 'Should not render two-line content container');
  assert.strictEqual(html.includes('lgam-domain-link__row--domain'), false, 'Should not render domain row');
  assert.strictEqual(html.includes('lgam-domain-link__row--component'), false, 'Should not render component row');
  console.log('  Passed: single-line domain link rendered correctly');
}

console.log('=== Suite 2: Two-line path with comp.lgam.capability ===');
{
  const comp = {
    id: 'test-capability',
    label: 'Test Capability',
    containers: ['CONT1'],
    type: 'reusable',
    lgam: {
      layer: 'Data and Information',
      domain: 'Data Management',
      capability: 'Data Quality & Cleansing',
      anchor: 'custom-anchor'
    }
  };
  const html = renderer.generateOnePanel(
    { containers: [{ id: 'CONT1', label: 'Container 1' }] },
    comp,
    { id: 'CONT1', label: 'Container 1' },
    1,
    comp.id
  );

  assert.ok(html.includes('lgam-domain-link--clamp'), 'Should include lgam-domain-link--clamp');
  assert.ok(html.includes('lgam-domain-link--data'), 'Should contain layer css class');
  assert.ok(html.includes('href="../../../../index.html#custom-anchor"'), 'Should respect comp.lgam.anchor when present');
  assert.ok(html.includes('<span class="lgam-domain-link__layer">Data</span>'), 'Should render short layer name');
  assert.ok(html.includes('class="lgam-domain-link__content"'), 'Must contain .lgam-domain-link__content');
  assert.ok(html.includes('class="lgam-domain-link__row lgam-domain-link__row--domain"'), 'Must contain .lgam-domain-link__row--domain');
  assert.ok(html.includes('<span class="lgam-domain-link__domain-name">Data Management</span>'), 'Must contain .lgam-domain-link__domain-name');
  assert.ok(html.includes('<span class="lgam-domain-link__chevron" aria-hidden="true">›</span>'), 'Must contain .lgam-domain-link__chevron');
  assert.ok(html.includes('class="lgam-domain-link__row lgam-domain-link__row--component"'), 'Must contain .lgam-domain-link__row--component');
  assert.ok(html.includes('<span class="lgam-domain-link__component-name">Data Quality &amp; Cleansing</span>'), 'Must contain .lgam-domain-link__component-name (escaped)');
  assert.ok(html.includes('<span class="lgam-domain-link__arrow" aria-hidden="true">→</span>'), 'Must contain .lgam-domain-link__arrow');
  assert.strictEqual(html.includes('<span class="lgam-domain-link__domain">'), false, 'Must not render single-line domain element');
  console.log('  Passed: two-line capability link rendered correctly');
}

console.log('=== Suite 3: Two-line path with comp.lgam.component ===');
{
  const comp = {
    id: 'test-component',
    label: 'Test Component',
    containers: ['CONT1'],
    type: 'domain',
    lgam: {
      layer: 'Capabilities',
      domain: 'Customer Services',
      component: 'Contact Center Routing'
    }
  };
  const html = renderer.generateOnePanel(
    { containers: [{ id: 'CONT1', label: 'Container 1' }] },
    comp,
    { id: 'CONT1', label: 'Container 1' },
    2,
    comp.id
  );

  assert.ok(html.includes('lgam-domain-link--clamp'), 'Should include lgam-domain-link--clamp');
  assert.ok(html.includes('href="../../../../index.html#capabilities"'), 'Should fall back to layer anchor');
  assert.ok(html.includes('<span class="lgam-domain-link__layer">Capabilities</span>'), 'Should render layer name');
  assert.ok(html.includes('class="lgam-domain-link__content"'), 'Must contain .lgam-domain-link__content');
  assert.ok(html.includes('class="lgam-domain-link__row lgam-domain-link__row--domain"'), 'Must contain .lgam-domain-link__row--domain');
  assert.ok(html.includes('<span class="lgam-domain-link__domain-name">Customer Services</span>'), 'Must contain .lgam-domain-link__domain-name');
  assert.ok(html.includes('<span class="lgam-domain-link__chevron" aria-hidden="true">›</span>'), 'Must contain .lgam-domain-link__chevron');
  assert.ok(html.includes('class="lgam-domain-link__row lgam-domain-link__row--component"'), 'Must contain .lgam-domain-link__row--component');
  assert.ok(html.includes('<span class="lgam-domain-link__component-name">Contact Center Routing</span>'), 'Must contain .lgam-domain-link__component-name');
  assert.ok(html.includes('<span class="lgam-domain-link__arrow" aria-hidden="true">→</span>'), 'Must contain .lgam-domain-link__arrow');
  console.log('  Passed: two-line component link rendered correctly');
}

console.log('=== Suite 4: No comp.lgam ===');
{
  const comp = {
    id: 'test-nolgam',
    label: 'Test No LGAM',
    containers: ['CONT1'],
    type: 'domain'
  };
  const html = renderer.generateOnePanel(
    { containers: [{ id: 'CONT1', label: 'Container 1' }] },
    comp,
    { id: 'CONT1', label: 'Container 1' },
    3,
    comp.id
  );
  assert.strictEqual(html.includes('lgam-domain-link'), false, 'Should not render domain link when comp.lgam is absent');
  console.log('  Passed: no domain link when comp.lgam absent');
}

console.log('\nAll diagram-renderer domain link tests passed successfully!');
