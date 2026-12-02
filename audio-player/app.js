/**
 * Audio player. Tracks (an optional MP3 plus a name, description and priority) are kept in the
 * browser's IndexedDB, so nothing leaves the device. The same database as the earlier version is
 * used, so tracks saved before are still there.
 */
(function () {
  'use strict';

  const ICONS = '../assets/img/icons.svg';
  const $ = (id) => document.getElementById(id);

  let db = null;
  let tracks = [];
  let currentId = null; // the track shown in the player
  let editingId = null;
  let pendingFile = null;
  let removeAudioOnSave = false;
  let dragging = -1;
  let playing = false;

  const audio = new Audio();

  /* --------------------------------------------------------------- database -- */

  const opening = indexedDB.open('AudioPlayerDB', 1);
  opening.onupgradeneeded = (event) => {
    const store = event.target.result;
    if (!store.objectStoreNames.contains('tracks')) store.createObjectStore('tracks', { keyPath: 'id' });
  };
  opening.onsuccess = (event) => {
    db = event.target.result;
    load();
  };
  opening.onerror = () => alert(TFS.t('saveFailed'));

  function load() {
    const request = db.transaction('tracks', 'readonly').objectStore('tracks').getAll();
    request.onsuccess = () => {
      tracks = request.result || [];
      for (const track of tracks) if (track.position === undefined) track.position = track.id || Date.now();
      sortTracks();
      renderList();
      showNowPlaying();
    };
  }

  function put(list, done) {
    const transaction = db.transaction('tracks', 'readwrite');
    const store = transaction.objectStore('tracks');
    for (const track of list) store.put(track);
    transaction.oncomplete = () => {
      load();
      done?.();
    };
    transaction.onerror = () => alert(TFS.t('saveFailed'));
  }

  function sortTracks() {
    tracks.sort((a, b) => {
      if (a.priority === 0 && b.priority !== 0) return 1;
      if (b.priority === 0 && a.priority !== 0) return -1;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return (a.position || 0) - (b.position || 0);
    });
  }

  const byId = (id) => tracks.find((t) => t.id === id);

  /* ----------------------------------------------------------------- player -- */

  const format = (seconds) => {
    if (!Number.isFinite(seconds)) return '00:00';
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(Math.floor(seconds % 60)).padStart(2, '0');
    return `${m}:${s}`;
  };

  function setPlaying(value) {
    playing = value;
    $('play-icon').setAttribute('href', `${ICONS}#${value ? 'pause' : 'play'}`);
    $('play').setAttribute('aria-label', TFS.t(value ? 'pause' : 'play'));
  }

  function resetProgress() {
    $('seek').value = 0;
    $('time-now').textContent = '00:00';
    $('time-left').textContent = '-00:00';
  }

  function showNowPlaying() {
    const track = byId(currentId);
    $('np-title').textContent = track ? track.name : TFS.t('nothingPlaying');
    $('np-desc').textContent = track ? track.desc || TFS.t(track.blob ? 'noDesc' : 'noteNoDesc') : '';
    $('np-file').textContent = track?.blob && track.fileName ? track.fileName : '';
    $('np-badge').hidden = !(track && track.priority > 0);
    $('np-badge').textContent = track ? `#${track.priority}` : '';
    $('play').disabled = !track?.blob;
  }

  function stop() {
    audio.pause();
    audio.removeAttribute('src');
    setPlaying(false);
    resetProgress();
  }

  function select(id) {
    currentId = id;
    const track = byId(id);
    stop();
    if (track?.blob) {
      audio.src = URL.createObjectURL(track.blob);
      audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
    showNowPlaying();
    renderList();
  }

  $('play').addEventListener('click', () => {
    if (!audio.src) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play();
      setPlaying(true);
    }
  });
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    $('seek').value = (audio.currentTime / audio.duration) * 100;
    $('time-now').textContent = format(audio.currentTime);
    $('time-left').textContent = `-${format(audio.duration - audio.currentTime)}`;
  });
  audio.addEventListener('ended', () => {
    setPlaying(false);
    resetProgress();
  });
  $('seek').addEventListener('input', () => {
    if (audio.duration) audio.currentTime = audio.duration * ($('seek').value / 100);
  });

  /* --------------------------------------------------------------- playlist -- */

  function iconButton(name, label, onClick) {
    const button = document.createElement('button');
    button.className = 'icon-btn icon-btn--sm';
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = `<svg class="icon icon--sm"><use href="${ICONS}#${name}"/></svg>`;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      onClick();
    });
    return button;
  }

  function renderTrack(track, index) {
    const row = document.createElement('div');
    row.className = 'track';
    if (track.id === currentId) row.classList.add('track--active');
    if (!track.blob) row.classList.add('track--note');
    row.addEventListener('click', () => select(track.id));

    const grip = document.createElement('span');
    grip.className = 'track__grip';
    grip.textContent = '⋮⋮';
    grip.title = TFS.t('drag');
    grip.addEventListener('click', (e) => e.stopPropagation());
    grip.addEventListener('mousedown', () => row.setAttribute('draggable', 'true'));
    for (const type of ['mouseup', 'mouseleave']) grip.addEventListener(type, () => row.setAttribute('draggable', 'false'));

    const info = document.createElement('div');
    info.className = 'track__info';
    const title = document.createElement('b');
    title.append(track.name);
    if (track.priority > 0) {
      const badge = document.createElement('span');
      badge.className = 'badge badge--accent';
      badge.textContent = `#${track.priority}`;
      title.append(badge);
    }
    const desc = document.createElement('span');
    desc.textContent = track.desc || TFS.t('noDesc');
    info.append(title, desc);
    if (track.blob && track.fileName) {
      const file = document.createElement('small');
      file.textContent = TFS.t('originalFile', { name: track.fileName });
      info.append(file);
    }

    const time = document.createElement('span');
    time.className = 'track__time';
    time.textContent = track.blob ? format(track.duration) : TFS.t('note');

    const actions = document.createElement('div');
    actions.className = 'track__actions';
    actions.append(iconButton('plus', TFS.t('edit'), () => edit(track.id)), iconButton('trash', TFS.t('delete'), () => remove(track.id)));
    actions.firstChild.innerHTML = '<svg class="icon icon--sm" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';

    row.append(grip, info, time, actions);

    row.addEventListener('dragstart', (e) => {
      dragging = index;
      row.classList.add('track--dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragend', () => {
      dragging = -1;
      for (const item of document.querySelectorAll('.track')) item.classList.remove('track--dragging', 'track--above', 'track--below');
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (dragging === -1 || dragging === index) return;
      const rect = row.getBoundingClientRect();
      const above = e.clientY - rect.top < rect.height / 2;
      row.classList.toggle('track--above', above);
      row.classList.toggle('track--below', !above);
    });
    row.addEventListener('dragleave', () => row.classList.remove('track--above', 'track--below'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      if (dragging === -1 || dragging === index) return;
      const rect = row.getBoundingClientRect();
      const above = e.clientY - rect.top < rect.height / 2;
      const reordered = [...tracks];
      const [moved] = reordered.splice(dragging, 1);
      let target = above ? index : index + 1;
      if (dragging < target) target--;
      reordered.splice(target, 0, moved);
      let next = 1;
      reordered.forEach((t, i) => {
        t.priority = t.priority > 0 ? next++ : 0;
        t.position = i;
      });
      put(reordered);
    });
    return row;
  }

  function renderList() {
    const list = $('playlist');
    list.replaceChildren();
    if (!tracks.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = TFS.t('empty');
      list.append(empty);
      return;
    }
    tracks.forEach((track, index) => list.append(renderTrack(track, index)));
  }

  /* ------------------------------------------------------------------ editor -- */

  function showEditor() {
    const editing = editingId !== null;
    $('editor-title').textContent = TFS.t(editing ? 'editTitle' : 'addTitle');
    $('save').textContent = TFS.t(editing ? 'save' : 'add');
    $('cancel-edit').hidden = !editing;
    const track = editing ? byId(editingId) : null;
    if (pendingFile) $('file-note').textContent = TFS.t('chosen', { name: pendingFile.name });
    else if (removeAudioOnSave) $('file-note').textContent = TFS.t('removed');
    else if (track?.blob) $('file-note').textContent = TFS.t('current', { name: track.fileName });
    else $('file-note').textContent = editing ? TFS.t('noFile') : '';
    $('remove-audio').hidden = !(track?.blob && !removeAudioOnSave);
  }

  function resetEditor() {
    editingId = null;
    pendingFile = null;
    removeAudioOnSave = false;
    $('track-name').value = '';
    $('track-desc').value = '';
    $('track-priority').value = '0';
    $('file-input').value = '';
    showEditor();
  }

  function chooseFile(file) {
    if (!file) return;
    if (file.type !== 'audio/mpeg' && !/\.mp3$/i.test(file.name)) {
      alert(TFS.t('onlyMp3'));
      return;
    }
    pendingFile = file;
    removeAudioOnSave = false;
    if (editingId === null) $('track-name').value = file.name.replace(/\.mp3$/i, '');
    showEditor();
  }

  function duration(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const probe = new Audio(url);
      probe.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve(probe.duration);
      };
      probe.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(0);
      };
    });
  }

  async function saveTrack() {
    const name = $('track-name').value.trim();
    if (!name) {
      alert(TFS.t('nameRequired'));
      return;
    }
    const desc = $('track-desc').value.trim();
    const priority = Math.max(0, parseInt($('track-priority').value, 10) || 0);
    const track = editingId !== null ? byId(editingId) : { id: Date.now(), blob: null, duration: 0, fileName: '', position: Date.now() };
    Object.assign(track, { name, desc, priority });
    if (removeAudioOnSave) Object.assign(track, { blob: null, duration: 0, fileName: '' });
    if (pendingFile) Object.assign(track, { blob: pendingFile, duration: await duration(pendingFile), fileName: pendingFile.name });
    const wasCurrent = track.id === currentId;
    put([track], () => {
      if (wasCurrent && (pendingFile || removeAudioOnSave)) select(track.id);
      resetEditor();
    });
  }

  function edit(id) {
    const track = byId(id);
    if (!track) return;
    editingId = id;
    pendingFile = null;
    removeAudioOnSave = false;
    $('track-name').value = track.name;
    $('track-desc').value = track.desc || '';
    $('track-priority').value = track.priority;
    showEditor();
    $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function remove(id) {
    if (!confirm(TFS.t('confirmDelete'))) return;
    if (editingId === id) resetEditor();
    const transaction = db.transaction('tracks', 'readwrite');
    transaction.objectStore('tracks').delete(id);
    transaction.oncomplete = () => {
      if (currentId === id) {
        currentId = null;
        stop();
      }
      load();
    };
  }

  function clearAll() {
    if (!confirm(TFS.t('confirmClear'))) return;
    resetEditor();
    const transaction = db.transaction('tracks', 'readwrite');
    transaction.objectStore('tracks').clear();
    transaction.oncomplete = () => {
      currentId = null;
      stop();
      load();
    };
  }

  /* -------------------------------------------------------------- zip in/out -- */

  async function exportZip() {
    if (!tracks.length) {
      alert(TFS.t('nothingToExport'));
      return;
    }
    $('export').disabled = true;
    $('export-text').textContent = TFS.t('exporting');
    try {
      const zip = new window.JSZip();
      const metadata = tracks.map((t) => {
        if (t.blob) zip.file(t.fileName, t.blob);
        return { id: t.id, name: t.name, desc: t.desc, priority: t.priority, duration: t.duration, fileName: t.fileName || '', position: t.position };
      });
      zip.file('metadata.json', JSON.stringify(metadata, null, 2));
      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `audio-playlist-${Date.now()}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch (error) {
      console.error(error);
      alert(TFS.t('exportFailed'));
    } finally {
      $('export').disabled = false;
      $('export-text').textContent = TFS.t('export');
    }
  }

  async function importZip(file) {
    if (!file) return;
    $('import').disabled = true;
    $('import-text').textContent = TFS.t('importing');
    try {
      const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
      if (!zip.files['metadata.json']) {
        alert(TFS.t('importInvalid'));
        return;
      }
      const metadata = JSON.parse(await zip.files['metadata.json'].async('string'));
      const prepared = [];
      for (const meta of metadata) {
        if (meta.fileName && zip.files[meta.fileName]) {
          meta.blob = new Blob([await zip.files[meta.fileName].async('arraybuffer')], { type: 'audio/mpeg' });
        } else {
          meta.blob = null;
          meta.fileName = '';
        }
        if (meta.position === undefined) meta.position = meta.id || Date.now();
        prepared.push(meta);
      }
      // The database is opened only now: the transaction would time out while the files unpack.
      put(prepared, () => alert(TFS.t('importDone')));
    } catch (error) {
      console.error(error);
      alert(TFS.t('importFailed'));
    } finally {
      $('import').disabled = false;
      $('import-text').textContent = TFS.t('import');
      $('import-input').value = '';
    }
  }

  /* ------------------------------------------------------------------ wiring -- */

  const zone = $('dropzone');
  $('file-input').addEventListener('change', (e) => chooseFile(e.target.files[0]));
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dropzone--over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('dropzone--over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dropzone--over');
    chooseFile(e.dataTransfer.files[0]);
  });
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $('file-input').click();
    }
  });
  $('remove-audio').addEventListener('click', () => {
    removeAudioOnSave = true;
    pendingFile = null;
    showEditor();
  });
  $('save').addEventListener('click', saveTrack);
  $('cancel-edit').addEventListener('click', resetEditor);
  $('export').addEventListener('click', exportZip);
  $('import').addEventListener('click', () => $('import-input').click());
  $('import-input').addEventListener('change', (e) => importZip(e.target.files[0]));
  $('clear').addEventListener('click', clearAll);

  TFS.onLang(() => {
    $('export-text').textContent = TFS.t('export');
    $('import-text').textContent = TFS.t('import');
    setPlaying(playing);
    showEditor();
    showNowPlaying();
    renderList();
  });
})();
