const $ = (id) => document.getElementById(id);
let images = [];

async function download(image) {
  const response = await fetch(image.link, { referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`${fileName(image)}: HTTP ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName(image);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function card(image) {
  const item = document.createElement('li');
  const isVideo = (image.type || '').startsWith('video/');
  const preview = document.createElement(isVideo ? 'video' : 'img');
  preview.src = image.link;
  if (isVideo) preview.controls = true;
  else preview.alt = image.title || image.id;

  const button = document.createElement('button');
  button.textContent = 'Download';
  button.addEventListener('click', () => {
    download(image).catch((error) => { $('status').textContent = `Error: ${error.message}`; });
  });

  item.append(preview, button);
  return item;
}

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('load').disabled = true;
  $('all').hidden = true;
  $('images').replaceChildren();
  $('status').textContent = 'Loading...';

  try {
    const id = albumId($('album').value);
    if (!id) throw new Error('That does not look like an album ID or URL.');
    const response = await fetch(`https://api.imgur.com/3/album/${id}/images`, {
      headers: { Authorization: `Client-ID ${$('client').value.trim()}` },
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(body.data?.error?.message || body.data?.error || `HTTP ${response.status}`);
    }

    images = body.data;
    $('images').append(...images.map(card));
    $('all').hidden = !images.length;
    $('status').textContent = `${images.length} files.`;
  } catch (error) {
    $('status').textContent = `Error: ${error.message}`;
  } finally {
    $('load').disabled = false;
  }
});

// One at a time, so the browser is not flooded. It may ask to allow multiple downloads.
$('all').addEventListener('click', async () => {
  $('all').disabled = true;
  const batch = images;
  const failed = [];
  for (const [i, image] of batch.entries()) {
    $('status').textContent = `Downloading ${i + 1} of ${batch.length}...`;
    await download(image).catch(() => failed.push(fileName(image)));
  }
  $('status').textContent = failed.length ? `Failed: ${failed.join(', ')}` : 'Done.';
  $('all').disabled = false;
});
