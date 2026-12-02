/**
 * Color inverter: inverts every chosen image in the browser and downloads the results as one ZIP.
 * Nothing is uploaded; the files never leave the device.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const input = $('file-input');
  const dropzone = $('dropzone');
  let files = [];
  let working = false;

  function showSelection() {
    $('selection').hidden = files.length === 0;
    $('count').textContent = TFS.t('count', { n: files.length });
    $('status').textContent = '';
    $('progress').hidden = true;
  }

  function addFiles(list) {
    const images = [...list].filter((f) => f.type.startsWith('image/'));
    if (!images.length) return;
    files = images;
    showSelection();
  }

  function invert(context, width, height) {
    const image = context.getImageData(0, 0, width, height);
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 255 - data[i];
      data[i + 1] = 255 - data[i + 1];
      data[i + 2] = 255 - data[i + 2];
    }
    context.putImageData(image, 0, 0);
  }

  function load(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(file.name));
      };
      img.src = url;
    });
  }

  async function run() {
    if (working || !files.length) return;
    working = true;
    $('run').disabled = true;
    $('progress').hidden = false;
    const zip = new window.JSZip();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
      $('status').textContent = TFS.t('working', { done: i + 1, total: files.length });
      $('bar').style.width = `${(i / files.length) * 100}%`;
      try {
        const { img, url } = await load(files[i]);
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        context.drawImage(img, 0, 0);
        invert(context, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        const base = files[i].name.replace(/\.[^.]+$/, '');
        zip.file(`inverted_${base}.png`, blob);
      } catch {
        failed++;
      }
    }
    if (failed === files.length) {
      $('status').textContent = TFS.t('failedAll');
    } else {
      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = 'inverted-images.zip';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      $('bar').style.width = '100%';
      $('status').textContent = failed ? TFS.t('doneSome', { n: failed }) : TFS.t('done');
    }
    $('run').disabled = false;
    working = false;
  }

  input.addEventListener('change', () => addFiles(input.files));
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dropzone--over');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dropzone--over'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dropzone--over');
    addFiles(e.dataTransfer.files);
  });
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });
  $('run').addEventListener('click', run);
  $('clear').addEventListener('click', () => {
    files = [];
    input.value = '';
    showSelection();
  });
  TFS.onLang(() => {
    if (!working) showSelection();
  });
})();
