// "Choose from Gallery" opens a small album with two photos, so the tour never needs your own.
// The chosen file then goes through the app's own code, which makes it smaller.
const PHOTOS = [
  ['rose-leaf.jpg', 'Rose leaf with dark spots'],
  ['blurry.jpg', 'Blurry plant'],
];
let chosen = '';
export const chosenPhoto = () => chosen;

function open(input: HTMLInputElement) {
  document.querySelector('.album')?.remove();
  const album = document.createElement('div');
  album.className = 'album';
  album.setAttribute('role', 'dialog');
  album.setAttribute('aria-label', 'Photos');
  album.innerHTML = `<div><strong>Photos</strong><button type="button" class="cancel">Cancel</button></div>
    <ul>${PHOTOS.map(([file, name]) => `<li><button type="button" data-file="${file}"><img src="photos/${file}" alt="${name}"></button></li>`).join('')}</ul>`;
  album.addEventListener('click', async (event) => {
    const button = (event.target as HTMLElement).closest('button');
    if (!button) return;
    const file = button.dataset.file;
    album.remove();
    if (!file) return;
    const blob = await (await fetch(`photos/${file}`)).blob();
    const list = new DataTransfer();
    list.items.add(new File([blob], file, { type: 'image/jpeg' }));
    chosen = file;
    input.files = list.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  document.body.append(album);
  album.querySelector('button')?.focus();
}

export function startGallery() {
  document.addEventListener('click', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.type !== 'file') return;
    event.preventDefault();
    open(input);
  }, true);
  // No camera in the tour. The app then says to choose a photo instead.
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('No camera in the tour'));
}
