import fs from 'node:fs';
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = list.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let seq = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') console.log('EXC', JSON.stringify(m.params).slice(0, 600)); };
const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evaluate = async (expression, awaitPromise = false) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise, userGesture: true });
  if (r.result.exceptionDetails) console.log('EVAL ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 500));
  return r.result?.result?.value;
};
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: 'http://127.0.0.1:8137/' });
await sleep(2200);
await evaluate("document.querySelector('#openInvitation').click()");
await sleep(1800);
await evaluate("localStorage.clear(); true");
await send('Page.navigate', { url: 'http://127.0.0.1:8137/' });
await sleep(2000);
await evaluate("document.querySelector('#openInvitation').click()");
await sleep(1800);
await evaluate("document.querySelector('#rsvp').scrollIntoView()");
await sleep(800);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('C:/tmp/shots/20-rsvp.png', Buffer.from(shot.result.data, 'base64'));

console.log('form markup', await evaluate(`(() => {
  return {
    hasForm: !!document.querySelector('#rsvpForm'),
    submitDisabled: document.querySelector('#rsvpSubmit').disabled,
    canRequest: typeof document.querySelector('#rsvpForm').requestSubmit,
    novalidate: document.querySelector('#rsvpForm').noValidate,
    formValid: document.querySelector('#rsvpForm').checkValidity(),
    fields: Array.from(document.querySelectorAll('#rsvpForm input, #rsvpForm textarea')).map(el => ({name: el.name, type: el.type, value: el.value, required: el.required, hidden: el.closest('[hidden]') ? true : false}))
  };
})()`));
await evaluate(`(() => {
  const n = document.querySelector('#fullName'); n.value = 'Test Guest'; n.dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelector('input[name="attending"][value="yes"]').click();
  const guests = document.querySelector('#guestCount'); guests.value = '2'; guests.dispatchEvent(new Event('input',{bubbles:true}));
  return {checked: document.querySelector('input[name="attending"]:checked')?.value, guestsHidden: document.querySelector('#guestsField').hidden, guestsVal: guests.value, status: document.querySelector('#rsvpStatus').textContent};
})()`);
console.log('before submit', await evaluate(`({status: document.querySelector('#rsvpStatus').textContent, nameErr: document.querySelector('#fullNameError').hidden, nameErrText: document.querySelector('#fullNameError').textContent, attErrText: document.querySelector('#attendingError').textContent})`));
console.log('listener test', await evaluate(`(() => {
  let fired = false;
  const f = document.querySelector('#rsvpForm');
  f.addEventListener('submit', () => { fired = true; }, {once: true});
  f.requestSubmit();
  return {fired};
})()`));
await sleep(2500);
console.log('after requestSubmit', await evaluate(`({
  status: document.querySelector('#rsvpStatus').textContent,
  nameErrText: document.querySelector('#fullNameError').textContent,
  nameErrHidden: document.querySelector('#fullNameError').hidden,
  attErrText: document.querySelector('#attendingError').textContent,
  guestErrText: document.querySelector('#guestCountError').textContent,
  formHidden: document.querySelector('#rsvpForm').hidden,
  doneHidden: document.querySelector('#rsvpDone').hidden,
  stored: localStorage.getItem('elijahBaptism.rsvp.v1'),
  mockRsvps: localStorage.getItem('elijahBaptism.mock.rsvps.v1'),
  submitting: document.querySelector('#rsvpSubmit').getAttribute('aria-busy'),
  submitLabel: document.querySelector('#rsvpSubmitLabel').textContent
})`));
console.log('click submit', await evaluate(`(() => { document.querySelector('#rsvpSubmit').click(); return true; })()`));
await sleep(2500);
console.log('after clicksubmit', await evaluate(`({
  status: document.querySelector('#rsvpStatus').textContent,
  nameErrText: document.querySelector('#fullNameError').textContent,
  nameErrHidden: document.querySelector('#fullNameError').hidden,
  formHidden: document.querySelector('#rsvpForm').hidden,
  doneHidden: document.querySelector('#rsvpDone').hidden,
  stored: localStorage.getItem('elijahBaptism.rsvp.v1'),
  mockRsvps: localStorage.getItem('elijahBaptism.mock.rsvps.v1'),
  submitLabel: document.querySelector('#rsvpSubmitLabel').textContent,
  disabled: document.querySelector('#rsvpSubmit').disabled
})`));
const shot2 = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('C:/tmp/shots/21-rsvp-after.png', Buffer.from(shot2.result.data, 'base64'));
ws.close();
