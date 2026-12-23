const DIRECT = /^\/([A-Za-z0-9]+)\.(jpe?g|png|gif|gifv|webp|mp4)$/i;

/** Work out what an Imgur link or bare ID points at, or null if it is neither. */
export function parseLink(input) {
  const text = input.trim();
  if (!text) return null;
  if (/^[A-Za-z0-9]{5,10}$/.test(text)) return { kind: 'album', id: text };
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|i)\./, '');
  if (host !== 'imgur.com') return null;
  const path = url.pathname.replace(/\/+$/, '');

  const direct = path.match(DIRECT);
  if (direct) {
    const [, id, extension] = direct;
    // .gifv is a web page wrapping an .mp4 file
    const ext = extension.toLowerCase() === 'gifv' ? 'mp4' : extension.toLowerCase();
    return { kind: 'direct', file: { id, name: `${id}.${ext}`, link: `https://i.imgur.com/${id}.${ext}`, video: ext === 'mp4' } };
  }

  const parts = path.split('/').filter(Boolean);
  const id = parts.at(-1)?.split('-').at(-1);
  if (!id || !/^[A-Za-z0-9]+$/.test(id) || parts.length > 3) return null;
  return { kind: ['a', 'gallery', 't'].includes(parts[0]) ? 'album' : 'image', id };
}

function toFile(image) {
  const extension = image.link.match(/\.(\w+)$/)?.[1] ?? 'jpg';
  return { id: image.id, name: `${image.id}.${extension}`, link: image.link, video: Boolean(image.type?.startsWith('video/')) };
}

async function api(path, client) {
  const response = await fetch(`https://api.imgur.com/3/${path}`, { headers: { Authorization: `Client-ID ${client}` } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.data?.error?.message || body.data?.error || `Imgur returned HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return body.data;
}

export async function filesFor(target, client) {
  if (target.kind === 'direct') return [target.file];
  if (!client) throw Object.assign(new Error('Add your Imgur client ID to open albums and page links.'), { needsClient: true });
  if (target.kind === 'image') return [toFile(await api(`image/${target.id}`, client))];
  try {
    return (await api(`album/${target.id}/images`, client)).map(toFile);
  } catch (error) {
    // gallery links can point at a single image
    if (error.status !== 404) throw error;
    return [toFile(await api(`image/${target.id}`, client))];
  }
}
