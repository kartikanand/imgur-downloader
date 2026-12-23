import { filesFor, parseLink } from './imgur.js';
import { zip } from './zip.js';

const $ = (id) => document.getElementById(id);
const files = new Map(); // id -> file
const selected = new Set();
let viewing = 0;

const status = (message) => { $('status').textContent = message; };

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function download(file) {
  const response = await fetch(file.link, { referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.blob();
}

function media(file, controls) {
  const element = document.createElement(file.video ? 'video' : 'img');
  element.src = file.link;
  if (file.video) Object.assign(element, { controls, muted: true, preload: 'metadata' });
  else Object.assign(element, { alt: file.name, loading: 'lazy' });
  return element;
}

function updateToolbar() {
  $('results').hidden = files.size === 0;
  $('count').textContent = `${selected.size} of ${files.size} selected`;
  $('select-all').checked = selected.size === files.size;
  $('select-all').indeterminate = selected.size > 0 && selected.size < files.size;
  $('zip').disabled = selected.size === 0;
}

function addFrame(file) {
  const frame = $('frame-template').content.firstElementChild.cloneNode(true);
  const open = frame.querySelector('.open');
  open.setAttribute('aria-label', `Preview ${file.name}`);
  open.append(media(file, false));
  open.addEventListener('click', () => show([...files.keys()].indexOf(file.id)));
  frame.querySelector('span').textContent = file.name;
  frame.querySelector('input').addEventListener('change', (event) => {
    if (event.target.checked) selected.add(file.id);
    else selected.delete(file.id);
    updateToolbar();
  });
  $('grid').append(frame);
}

async function fetchLink(text) {
  const target = parseLink(text);
  if (!target) return status('That does not look like an Imgur link.');
  $('fetch').disabled = true;
  status('Fetching…');
  try {
    const found = await filesFor(target, $('client').value.trim());
    const fresh = found.filter((file) => !files.has(file.id));
    for (const file of fresh) {
      files.set(file.id, file);
      selected.add(file.id);
      addFrame(file);
    }
    $('link').value = '';
    status(fresh.length ? `Added ${fresh.length}.` : 'Nothing new in that link.');
    updateToolbar();
  } catch (error) {
    if (error.needsClient) $('settings').open = true;
    status(error.message);
  } finally {
    $('fetch').disabled = false;
  }
}

function show(index) {
  const all = [...files.values()];
  viewing = (index + all.length) % all.length;
  $('stage').replaceChildren(media(all[viewing], true));
  if (!$('viewer').open) $('viewer').showModal();
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  fetchLink($('link').value);
});

// pasting a link anywhere fetches it straight away
document.addEventListener('paste', (event) => {
  if (event.target.id === 'client') return;
  const text = event.clipboardData.getData('text');
  if (!parseLink(text)) return;
  event.preventDefault();
  $('link').value = text.trim();
  fetchLink(text);
});

document.addEventListener('dragover', (event) => { event.preventDefault(); document.body.classList.add('dragging'); });
document.addEventListener('dragleave', (event) => { if (!event.relatedTarget) document.body.classList.remove('dragging'); });
document.addEventListener('drop', (event) => {
  event.preventDefault();
  document.body.classList.remove('dragging');
  const text = event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text');
  if (text) fetchLink(text.split(/\r?\n/).find((line) => line && !line.startsWith('#')) ?? '');
});

$('select-all').addEventListener('change', (event) => {
  selected.clear();
  if (event.target.checked) for (const id of files.keys()) selected.add(id);
  for (const box of $('grid').querySelectorAll('input')) box.checked = event.target.checked;
  updateToolbar();
});

$('clear').addEventListener('click', () => {
  files.clear();
  selected.clear();
  $('grid').replaceChildren();
  status('');
  updateToolbar();
});

$('zip').addEventListener('click', async () => {
  const batch = [...files.values()].filter((file) => selected.has(file.id));
  const done = [];
  const failed = [];
  $('zip').disabled = true;
  $('progress').hidden = false;
  $('progress').max = batch.length;
  // one at a time, so Imgur is not flooded
  for (const [i, file] of batch.entries()) {
    $('progress').value = i;
    status(`Downloading ${i + 1} of ${batch.length}…`);
    try {
      done.push({ name: file.name, data: new Uint8Array(await (await download(file)).arrayBuffer()) });
    } catch {
      failed.push(file.name);
    }
  }
  if (done.length) save(zip(done), 'imgur.zip');
  $('progress').hidden = true;
  status(failed.length ? `Saved ${done.length}. Failed: ${failed.join(', ')}` : `Saved ${done.length} to imgur.zip.`);
  updateToolbar();
});

$('previous').addEventListener('click', () => show(viewing - 1));
$('next').addEventListener('click', () => show(viewing + 1));
$('close').addEventListener('click', () => $('viewer').close());
$('viewer').addEventListener('close', () => $('stage').replaceChildren());
$('viewer').addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') show(viewing - 1);
  if (event.key === 'ArrowRight') show(viewing + 1);
});
$('save-one').addEventListener('click', async () => {
  const file = [...files.values()][viewing];
  try {
    save(await download(file), file.name);
  } catch (error) {
    $('viewer').close();
    status(`Could not download ${file.name}: ${error.message}`);
  }
});
