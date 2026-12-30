// The tour. It opens the app's own screens inside a phone and presses the real buttons, one short step at a time.
const $ = (selector) => document.querySelector(selector);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const day = (days) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('en-CA');

// A step: [what it says, what it does, where, what it types]. "~Words" finds a button by its text.
// Steps without words are done before you look.
const IDENTIFIED = [['', 'tap', '[aria-label="Use sample photo 1"]'], ['', 'tap', '~Identify Plant'], ['', 'until', '[aria-label=Result]']];
const CHAPTERS = [
  { name: 'Find out what a plant is', page: '/', steps: [
    ['Tap Plant Identification.', 'tap', 'a[href="/identify"]'],
    ['Take a photo or choose one. Here it is a sample.', 'tap', '[aria-label="Use sample photo 1"]'],
    ['Tap Identify Plant.', 'tap', '~Identify Plant'],
    ['The app sends the photo to Google Gemini. This tour uses a prepared answer.', 'until', '[aria-label=Result]'],
    ['You get the name, and a warning that the AI can be wrong.', 'look', '[aria-label=Result] h2'],
    ['Open Light, water and soil to see how to care for it.', 'tap', '~Light, water and soil']] },
  { name: 'Save it to your garden', page: '/identify', before: IDENTIFIED, steps: [
    ['Tap Save to My Garden.', 'tap', '~Save to My Garden'],
    ['The button changes. Open your garden.', 'tap', '~Open My Garden'],
    ['The rose is there with its photo, next to the fig.', 'look', '~~Garden rose']] },
  { name: 'Check a sick leaf', page: '/disease', steps: [
    ['Tap Choose from Gallery.', 'tap', '~Choose from Gallery'],
    ['Pick the rose leaf with dark spots. The phone makes the photo smaller and removes its location.', 'tap', '[data-file="rose-leaf.jpg"]'],
    ['Tap Detect Disease.', 'tap', '~Detect Disease'],
    ['The answer names the problem and how urgent it is.', 'until', '~~Plant Condition'],
    ['It says what to do now.', 'look', '~~Recommended Actions'],
    ['Open Treatment & Care for the causes and the options.', 'tap', '~Treatment & Care']] },
  { name: 'Get an honest “I can’t tell”', page: '/disease', steps: [
    ['This time, choose a photo that is out of focus.', 'tap', '~Choose from Gallery'],
    ['Pick the blurry one.', 'tap', '[data-file="blurry.jpg"]'],
    ['Tap Detect Disease.', 'tap', '~Detect Disease'],
    ['The app says the photo was not checked. It never calls an unclear plant healthy.', 'until', '[role=alert]']] },
  { name: 'Set a care reminder', page: '/garden', steps: [
    ['Type what you want to remember, then tap plus.', 'type', '[aria-label="What to remind you about"]', 'Feed the fig'],
    ['', 'tap', '~Add'],
    ['Pick a day.', 'type', '#due-date', day(7)],
    ['Open Recurrence.', 'tap', '#recurrence'],
    ['Choose Monthly.', 'tap', '~Monthly'],
    ['Save it.', 'tap', '~Add Reminder'],
    ['Watering is due today. Tick it, and it moves to next week.', 'tap', '[aria-label="Mark as done: Water the fig"]']] },
  { name: 'Look back and change settings', page: '/', steps: [
    ['Home shows what you did last. Tap View All.', 'tap', '~View All'],
    ['Every check and every saved plant is in this list.', 'look', '~~Added Fiddle-leaf fig'],
    ['Open Profile.', 'tap', 'nav [aria-label=Profile]'],
    ['Tap Settings.', 'tap', '~Settings'],
    ['Turn reminder notifications off or on.', 'tap', '#push-notifications']] },
  { name: 'Install it on a phone', page: '/', device: 'android', steps: [
    ['Tap Install. There is no app store.', 'tap', '~Install'],
    ['The app sees which phone you have. Open the Android steps.', 'tap', '~Install on Android'],
    ['On your own phone you would now tap Install app in the Chrome menu.', 'look', '~~Tap the menu button'],
    ['GreenHealth is on the home screen. Tap it.', 'home'],
    ['It opens in its own window, and the install box is gone.', 'look', 'h1']] },
];
const INSTALL = {
  iphone: ['The iPhone steps, as the app shows them.', '~Install on iOS'],
  android: ['The Android steps, as the app shows them.', '~Install on Android'],
  computer: ['The computer steps, as the app shows them.', '~Install on Desktop'],
};

let turn = 0; // goes up when a new chapter starts, so the old one stops
const frame = $('.phone iframe');
const finger = $('.finger');
const home = $('.home');
const wait = (ms) => new Promise((done) => setTimeout(done, calm ? Math.min(ms, 60) : ms));
const page = () => frame.contentDocument;
$('.clock').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ .M/, '');

function find(target) {
  if (!target.startsWith('~')) return page().querySelector(target);
  const anything = target.startsWith('~~'), words = target.replace(/^~+/, '');
  const all = [...page().querySelectorAll(anything ? 'h3,h4,p,span' : 'button,a,[role=option],[role=tab]')].filter((e) => e.getClientRects().length);
  return all.find((e) => e.textContent.trim() === words) ?? all.find((e) => e.textContent.includes(words));
}
async function findSoon(target, mine) {
  for (let i = 0; i < 100; i++) {
    const element = find(target);
    if (element && !element.disabled) return element;
    await new Promise((done) => setTimeout(done, 60));
    if (mine !== turn) return null;
  }
  return null;
}

async function open(path, more = {}) {
  const loaded = new Promise((done) => frame.addEventListener('load', done, { once: true }));
  frame.src = `phone.html?${new URLSearchParams({ page: path, turn, ...more })}`;
  await loaded;
  while (!page().querySelector('h1')) await wait(30);
}

// Scrolls only inside the phone. scrollIntoView would also move this page.
async function show(element) {
  const inside = frame.contentWindow;
  let box = element.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(inside.getComputedStyle(box).overflowY))) box = box.parentElement;
  const fixed = element.closest('.app-nav,.album,[role=listbox]');
  if (fixed) return;
  const at = element.getBoundingClientRect(), top = box ? box.getBoundingClientRect().top : 0, height = box ? box.clientHeight : inside.innerHeight - 90;
  if (at.top >= top + 12 && at.bottom <= top + height - 12) return;
  (box ?? inside).scrollBy({ top: at.top - top - height / 4, behavior: calm ? 'auto' : 'smooth' });
  await wait(520);
}
async function point(element, press) {
  await show(element);
  const at = element.getBoundingClientRect(), ownPage = element.ownerDocument === document, phone = frame.parentElement.getBoundingClientRect();
  finger.hidden = false;
  const x = at.left + Math.min(at.width / 2, 150), y = at.top + Math.min(at.height / 2, 60);
  finger.style.translate = ownPage ? `${x - phone.left - 11}px ${y - phone.top - 11}px` : `${frame.offsetLeft + x}px ${frame.offsetTop + y}px`;
  await wait(650);
  if (!press) return;
  finger.classList.add('press');
  await wait(180);
  finger.classList.remove('press');
}
// Menus open on pointer down, tabs on mouse down, and lists choose on pointer up, so a plain click is not enough.
function press(element) {
  const { PointerEvent, MouseEvent } = frame.contentWindow, how = { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' };
  element.dispatchEvent(new PointerEvent('pointermove', how));
  element.dispatchEvent(new PointerEvent('pointerdown', how));
  element.dispatchEvent(new MouseEvent('mousedown', how));
  element.dispatchEvent(new PointerEvent('pointerup', how));
  if (element.isConnected) element.click();
}
function fill(element, value) {
  const inside = frame.contentWindow;
  Object.getOwnPropertyDescriptor(inside.HTMLInputElement.prototype, 'value').set.call(element, value);
  element.dispatchEvent(new inside.Event('input', { bubbles: true }));
}

async function act([says, kind, target, value], mine) {
  if (kind === 'home') {
    finger.hidden = true;
    home.hidden = false;
    await wait(900);
    if (mine !== turn) return;
    await point(home.querySelector('img'), true);
    if (mine !== turn) return;
    await open('/', { installed: 1 });
    if (mine !== turn) return;
    home.hidden = true;
    finger.hidden = true;
    return;
  }
  const element = await findSoon(target, mine);
  if (!element) {
    if (mine === turn) console.error(`The tour could not find ${target}`);
    return;
  }
  if (kind === 'until') return show(element);
  if (says) await point(element, kind !== 'look');
  if (mine !== turn) return;
  if (kind === 'tap') press(element);
  if (kind === 'type') {
    if (element.type === 'date' || !says) return fill(element, value);
    for (let n = 1; n <= value.length; n++) {
      fill(element, value.slice(0, n));
      await wait(70);
      if (mine !== turn) return;
    }
  }
}

function list(open) {
  $('#chapters').innerHTML = CHAPTERS.map((c, i) => `<li class="${i === open ? 'open' : ''}"><button type="button" class="name" data-n="${i}" aria-expanded="${i === open}"><i>${i + 1}</i>${c.name}</button>${i === open ? `<div class="inside"><ul class="steps" aria-live="polite">${c.steps.filter(([says]) => says).map(([says]) => `<li>${says}</li>`).join('')}</ul><div class="go">${CHAPTERS[i + 1] ? `<button type="button" class="next" data-n="${i + 1}">Next: ${CHAPTERS[i + 1].name}</button>` : ''}<button type="button" data-n="${i}">Play again</button></div></div>` : ''}</li>`).join('');
}
function start(i) {
  list(i);
  finger.hidden = true;
  home.hidden = true;
  return ++turn;
}
async function play(i) {
  const mine = start(i), chapter = CHAPTERS[i];
  await open(chapter.page, chapter.device ? { device: chapter.device } : {});
  for (const step of chapter.before ?? []) { if (mine !== turn) return; await act(step, mine); }
  const lines = document.querySelectorAll('.steps li');
  let n = -1;
  for (const step of chapter.steps) {
    if (mine !== turn) return;
    if (step[0]) {
      n += 1;
      lines.forEach((l, k) => { l.className = k < n ? 'done' : k === n ? 'now' : ''; });
      $('#now').textContent = step[0];
      await wait(900); // time to read the line first
      if (mine !== turn) return;
    }
    await act(step, mine);
    await wait(step[0] ? 1500 : 300);
  }
  if (mine !== turn) return;
  lines.forEach((l) => { l.className = 'done'; });
  finger.hidden = true;
  $('#now').textContent = CHAPTERS[i + 1] ? `Next: ${CHAPTERS[i + 1].name}` : 'That was the last step.';
}
// Shows the app's own install steps for one kind of device.
async function install(device) {
  const mine = start(-1), [says, button] = INSTALL[device];
  $('#now').textContent = says;
  await open('/install', { device });
  await act([says, 'tap', button], mine);
  await wait(900);
  if (mine === turn) finger.hidden = true;
}

const goToPhone = () => $(innerWidth > 860 ? 'main' : '.stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.n) return play(Number(button.dataset.n));
  if (button.dataset.play) {
    play(Number(button.dataset.play));
    $('.open .name').focus({ preventScroll: true });
    goToPhone();
  }
  if (button.dataset.install) {
    install(button.dataset.install);
    goToPhone();
  }
});
if (calm) {
  list(0);
  open('/');
} else play(0);
