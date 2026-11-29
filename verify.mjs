import fs from 'node:fs';

const BASE = 'http://127.0.0.1:9222';
const OUT = '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const list = await (await fetch(BASE + '/json/list')).json();
const target = list.find(t => t.type === 'page');
if (!target) throw new Error('no page target');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push('EXCEPTION ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 400));
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push('CONSOLE ' + msg.params.args.map(a => a.value).join(' '));
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') consoleErrors.push('LOG ' + msg.params.entry.text);
};
function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function evaluate(expression, awaitPromise = false) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise, userGesture: true });
  if (r.result && r.result.exceptionDetails) {
    console.log('EVAL ERROR:', JSON.stringify(r.result.exceptionDetails).slice(0, 500));
    return null;
  }
  return r.result ? r.result.result.value : null;
}
async function shot(name, full = false, scale = 0.6) {
  let params = { format: 'png' };
  if (full) {
    const lm = await send('Page.getLayoutMetrics');
    const cs = lm.result.cssContentSize;
    params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(cs.width), height: Math.ceil(cs.height), scale } };
  }
  const r = await send('Page.captureScreenshot', params);
  if (!r.result || !r.result.data) { console.log('SHOT FAILED', name, JSON.stringify(r).slice(0, 200)); return; }
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'));
  console.log('shot', name);
}
async function viewport(width, height, mobile = width < 600) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height });
}
async function goto() {
  await send('Page.navigate', { url: 'http://127.0.0.1:8137/' });
  await sleep(2600);
  await evaluate('document.fonts.ready.then(()=>true)', true);
  await sleep(300);
}
async function openCover() {
  await evaluate("document.querySelector('#openInvitation').click()");
  await sleep(2200);
}
async function scrollTo(sel) {
  await evaluate(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'start'})`);
  await sleep(700);
}
async function scrollWidths() {
  return evaluate(`({inner: window.innerWidth, doc: document.documentElement.scrollWidth, body: document.body.scrollWidth})`);
}

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

await viewport(390, 844);
await goto();
await shot('01-cover-390');
console.log('cover', await evaluate(`({cover: !document.querySelector('#cover').hidden, locked: document.body.classList.contains('is-locked'), overview: document.querySelector('#openInvitation').getAttribute('aria-label'), font: getComputedStyle(document.querySelector('.hero__name')).fontFamily})`));
await openCover();
await shot('02-hero-390');
console.log('scroll390', await scrollWidths());
console.log('openState', await evaluate(`({coverHidden: document.querySelector('#cover').hidden, pageInert: document.querySelector('#page').hasAttribute('inert'), focused: document.activeElement.id, regHidden: document.querySelector('#registry').hidden, devBanner: !document.querySelector('#devBanner').hidden})`));
console.log('design', await evaluate(`({
  photoSlots: document.querySelectorAll('[data-photo-slot]').length,
  placeholders: document.querySelectorAll('.photo__placeholder').length,
  illustrationSlots: document.querySelectorAll('[data-art-slot]').length,
  illustrationImgs: document.querySelectorAll('.art img').length,
  swatches: document.querySelectorAll('#dressSwatches .swatch').length,
  hairlineRules: getComputedStyle(document.querySelector('.countdown'),'::before').backgroundImage.includes('radial-gradient'),
  trackedCaps: Array.from(document.querySelectorAll('h1,h2,h3,p,label,span')).some(el => getComputedStyle(el).textTransform === 'uppercase' && parseFloat(getComputedStyle(el).letterSpacing) > 0.5)
})`));
await shot('03-full-390', true);

// RSVP flow
console.log('rsvpBefore', await evaluate(`({formHidden: document.querySelector('#rsvpForm').hidden, doneHidden: document.querySelector('#rsvpDone').hidden})`));
await evaluate(`(() => {
  const name = document.querySelector('#fullName');
  name.value = 'Test Guest';
  name.dispatchEvent(new Event('input', {bubbles:true}));
  document.querySelector('input[name="attending"][value="yes"]').click();
  const guests = document.querySelector('#guestCount');
  guests.value = '2';
  guests.dispatchEvent(new Event('input', {bubbles:true}));
  const msg = document.querySelector('#message');
  msg.value = 'We would not miss it for the world.';
  msg.dispatchEvent(new Event('input', {bubbles:true}));
  document.querySelector('#rsvpForm').requestSubmit();
  return true;
})()`);
await sleep(1800);
console.log('rsvpAfter', await evaluate(`({formHidden: document.querySelector('#rsvpForm').hidden, doneHidden: document.querySelector('#rsvpDone').hidden, thanks: document.querySelector('#rsvpDoneTitle').textContent, body: document.querySelector('#rsvpDoneBody').textContent.slice(0,60), regHidden: document.querySelector('#registry').hidden, skeletons: document.querySelectorAll('.gift--skeleton').length})`));
await scrollTo('#registry');
await shot('04-registry-390');
console.log('gifts', await evaluate(`Array.from(document.querySelectorAll('#giftList .gift')).map(li => li.innerText.replace(/\\n+/g,' | '))`));

// Reserve the first item
await evaluate(`document.querySelector('#giftList .gift .gift__action button').click()`);
await sleep(500);
console.log('dialog', await evaluate(`({open: document.querySelector('#reserveDialog').open, title: document.querySelector('#dialogTitle').textContent, gift: document.querySelector('#dialogGift').textContent})`));
await shot('05-dialog-390');
await evaluate(`document.querySelector('#dialogConfirm').click()`);
await sleep(1800);
console.log('dialogAfter', await evaluate(`({title: document.querySelector('#dialogTitle').textContent, body: document.querySelector('#dialogBody').textContent, actionsHidden: document.querySelector('#dialogActions').hidden, giftHidden: document.querySelector('#dialogGift').hidden})`));
await shot('06-dialog-thanks-390');
await evaluate(`document.querySelector('#dialogClose').click()`);
await sleep(600);
console.log('afterReserve', await evaluate(`({giftRows: Array.from(document.querySelectorAll('#giftList .gift')).map(li => li.innerText.replace(/\\n+/g, ' | '))})`));
await shot('07-registry-reserved-390');

// No browser memory: a reload must show a fresh form.
await goto();
await sleep(1000);
console.log('afterReloadFresh', await evaluate(`({coverHidden: document.querySelector('#cover').hidden, doneHidden: document.querySelector('#rsvpDone').hidden, formHidden: document.querySelector('#rsvpForm').hidden, regHidden: document.querySelector('#registry').hidden, thanks: document.querySelector('#rsvpDoneTitle').textContent})`));

// Duplicate RSVP: the mock rsvp list still enforces the name check.
await goto();
await openCover();
await evaluate(`(() => {
  const n = document.querySelector('#fullName'); n.value = '  test   guest '; n.dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelector('input[name="attending"][value="yes"]').click();
  document.querySelector('#rsvpForm').requestSubmit();
  return true;
})()`);
await sleep(1600);
console.log('duplicate', await evaluate(`({doneHidden: document.querySelector('#rsvpDone').hidden, thanks: document.querySelector('#rsvpDoneTitle').textContent, note: document.querySelector('#rsvpDoneNote').textContent, noteHidden: document.querySelector('#rsvpDoneNote').hidden, regHidden: document.querySelector('#registry').hidden})`));

// Unique name with the last item slots: simulate cap by seeding mock reservations
console.log('capTest', await evaluate(`(async () => {
  const KEYS = 'elijahBaptism.mock.reservations.v1';
  const gift = window.INVITATION_CONFIG.gifts.find(g => g.type === 'item' && g.maxReservations);
  const rows = [];
  for (let i = 0; i < gift.maxReservations - 1; i++) rows.push({ giftId: gift.id, giftName: gift.name, guestName: 'Seed ' + i });
  localStorage.setItem(KEYS, JSON.stringify(rows));
  return rows.length;
})()`, true));
await goto();
await openCover();
await evaluate(`(() => {
  const n = document.querySelector('#fullName'); n.value = 'Cap Tester'; n.dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelector('input[name="attending"][value="yes"]').click();
  document.querySelector('#rsvpForm').requestSubmit();
  return true;
})()`);
await sleep(1600);
await scrollTo('#registry');
console.log('lastSlot', await evaluate(`(() => {
  const gift = window.INVITATION_CONFIG.gifts.find(g => g.type === 'item' && g.maxReservations);
  const row = Array.from(document.querySelectorAll('#giftList .gift')).find(li => li.dataset.giftId === gift.id);
  return row ? row.innerText.replace(/\\n+/g, ' | ') : 'missing';
})()`));
// Reserve the last slot via the UI
await evaluate(`(() => {
  const gift = window.INVITATION_CONFIG.gifts.find(g => g.type === 'item' && g.maxReservations);
  const row = Array.from(document.querySelectorAll('#giftList .gift')).find(li => li.dataset.giftId === gift.id);
  row.querySelector('button').click();
})()`);
await sleep(300);
await evaluate(`document.querySelector('#dialogConfirm').click()`);
await sleep(1500);
await evaluate(`document.querySelector('#dialogClose').click()`);
await sleep(500);
console.log('afterLastSlot', await evaluate(`(() => {
  const gift = window.INVITATION_CONFIG.gifts.find(g => g.type === 'item' && g.maxReservations);
  const row = Array.from(document.querySelectorAll('#giftList .gift')).find(li => li.dataset.giftId === gift.id);
  return row.innerText.replace(/\\n+/g, ' | ');
})()`));
// Now seed to full and check the claimed state
await evaluate(`(() => {
  const rows = JSON.parse(localStorage.getItem('elijahBaptism.mock.reservations.v1'));
  const gift = window.INVITATION_CONFIG.gifts.find(g => g.type === 'item' && g.maxReservations);
  rows.push({ giftId: gift.id, giftName: gift.name, guestName: 'Cap Tester' });
  while (rows.filter(r => r.giftId === gift.id).length < gift.maxReservations) rows.push({ giftId: gift.id, giftName: gift.name, guestName: 'Extra ' + rows.length });
  localStorage.setItem('elijahBaptism.mock.reservations.v1', JSON.stringify(rows));
  document.querySelector('#refreshCounts').click();
})()`);
await sleep(1200);
console.log('fullState', await evaluate(`(() => {
  const gift = window.INVITATION_CONFIG.gifts.find(g => g.type === 'item' && g.maxReservations);
  const row = Array.from(document.querySelectorAll('#giftList .gift')).find(li => li.dataset.giftId === gift.id);
  const button = row.querySelector('button');
  return { text: row.innerText.replace(/\\n+/g, ' | '), disabled: button ? button.disabled : 'already reserved (no button)' };
})()`));
await shot('07b-claimed-390');

// Width sweep
const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440];
for (const w of widths) {
  await viewport(w, w < 600 ? 800 : 1000);
  await sleep(350);
  const sw = await scrollWidths();
  console.log('width', w, JSON.stringify(sw), sw.doc > sw.inner ? 'OVERFLOW' : 'ok');
}
await viewport(320, 720);
await shot('08-hero-320');
await viewport(768, 1000);
await sleep(300);
await shot('09-hero-768');
await shot('10-full-768', true);

// Desktop fresh
await viewport(1440, 1000, false);
await evaluate(`localStorage.clear(); true`);
await goto();
await shot('11-cover-1440');
await openCover();
await shot('12-hero-1440');
await shot('13-full-1440', true);

// Reduced motion
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await goto();
await evaluate(`document.querySelector('#openInvitation').click()`);
await sleep(250);
console.log('reducedMotion', await evaluate(`({coverHidden: document.querySelector('#cover').hidden, pageVisible: getComputedStyle(document.querySelector('#page')).visibility, revealsVisible: Array.from(document.querySelectorAll('[data-reveal]')).every(el => getComputedStyle(el).opacity === '1')})`));

// Basic a11y structure
console.log('a11y', await evaluate(`(() => {
  const namelessButtons = Array.from(document.querySelectorAll('button')).filter(b => !(b.textContent.trim() || b.getAttribute('aria-label') || b.getAttribute('title'))).length;
  const unlabeled = Array.from(document.querySelectorAll('input, textarea')).filter(el => el.type !== 'hidden' && !el.closest('label') && !document.querySelector('label[for="' + el.id + '"]') && !el.getAttribute('aria-label')).map(el => el.id || el.name);
  const headings = Array.from(document.querySelectorAll('h1,h2,h3')).map(h => h.tagName + ':' + h.textContent.trim().slice(0,32));
  return { namelessButtons, unlabeled, headings, imgsNoAlt: document.querySelectorAll('img:not([alt])').length, h1count: document.querySelectorAll('h1').length };
})()`));

// Ignore the browser's network-level "Failed to load resource" lines; report JS errors.
const relevantErrors = consoleErrors.filter(line => !/Failed to load resource/.test(line));
console.log('ERRORS', relevantErrors.length ? relevantErrors : 'none');
ws.close();
