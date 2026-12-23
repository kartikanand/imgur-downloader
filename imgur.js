// Accepts a bare ID, imgur.com/a/<id>, or imgur.com/a/some-title-<id>.
function albumId(input) {
  const path = input.trim().split(/[?#]/)[0].replace(/\/+$/, '');
  const id = path.split('/').pop().split('-').pop();
  return /^[A-Za-z0-9]+$/.test(id) ? id : null;
}

// Name each file after its image ID, keeping the original extension.
function fileName(image) {
  return image.id + image.link.match(/\.\w+$/)[0];
}
