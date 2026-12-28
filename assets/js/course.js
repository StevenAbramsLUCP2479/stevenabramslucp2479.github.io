/* Course content is decrypted locally; no password or key is persisted. */
(() => {
  'use strict';
  const root = document.getElementById('course');
  if (!root) return;
  const messages = root.lang === 'en' ? {
    opening: 'Opening course…',
    empty: 'No files are available yet.',
    opened: 'Course opened. Select a folder to view the material.',
    network: 'The course material could not be loaded. Please try again.',
    unsupported: 'Open this page via HTTPS or localhost in a recent browser.',
    failed: 'The password is incorrect or the course material could not be opened.'
  } : {
    opening: 'Cursus openen…',
    empty: 'Er zijn nog geen bestanden beschikbaar.',
    opened: 'Cursus geopend. Kies een map om het materiaal te bekijken.',
    network: 'Het cursusmateriaal kon niet worden geladen. Probeer het opnieuw.',
    unsupported: 'Open deze pagina via HTTPS of localhost in een recente browser.',
    failed: 'Het wachtwoord is onjuist of het cursusmateriaal kon niet worden geopend.'
  };
  const form = document.getElementById('course-login');
  const password = document.getElementById('course-password');
  const status = document.getElementById('course-status');
  const content = document.getElementById('course-content');
  const folders = document.getElementById('course-folders');
  const urls = [];
  const bytes = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const lock = () => {
    urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    folders.replaceChildren();
    content.hidden = true;
    form.hidden = false;
    password.value = '';
    status.textContent = '';
  };
  document.getElementById('course-logout').addEventListener('click', () => {
    lock();
    password.focus();
  });
  window.addEventListener('pagehide', lock);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('button');
    submit.disabled = true;
    status.textContent = messages.opening;
    try {
      if (!window.crypto || !crypto.subtle) throw new Error('unsupported');
      let payload;
      try {
        const response = await fetch(root.dataset.content, { cache: 'no-store' });
        if (!response.ok) throw new Error();
        payload = await response.json();
      } catch (_) { throw new Error('network'); }
      const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.value), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(payload.salt), iterations: payload.iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(payload.iv) }, key, bytes(payload.data));
      const course = JSON.parse(new TextDecoder().decode(plain));
      const renderFolder = folder => {
        const details = document.createElement('details');
        const title = document.createElement('summary');
        title.textContent = folder.name;
        details.append(title);
        const children = folder.folders || [];
        if (!folder.files.length && !children.length) {
          const empty = document.createElement('p');
          empty.textContent = messages.empty;
          details.append(empty);
        } else if (folder.files.length) {
          const list = document.createElement('ul');
          for (const file of folder.files) {
            const item = document.createElement('li');
            const link = document.createElement('a');
            const url = URL.createObjectURL(new Blob([bytes(file.data)], { type: 'application/octet-stream' }));
            urls.push(url);
            link.href = url;
            link.download = file.name;
            link.textContent = file.name;
            item.append(link);
            list.append(item);
          }
          details.append(list);
        }
        for (const child of children) details.append(renderFolder(child));
        return details;
      };
      for (const folder of course.folders) folders.append(renderFolder(folder));
      password.value = '';
      form.hidden = true;
      content.hidden = false;
      status.textContent = messages.opened;
      document.getElementById('course-logout').focus();
    } catch (error) {
      lock();
      status.textContent = error.message === 'network' ? messages.network : error.message === 'unsupported' ? messages.unsupported : messages.failed;
      password.focus();
    } finally { submit.disabled = false; }
  });
})();
