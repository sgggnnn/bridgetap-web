import {decodeReplay} from './replay.js';

const byId = id => document.getElementById(id);
const status = message => { byId('status').textContent = message; };
const route = location.pathname.match(/^\/replay(?:\/([a-f0-9-]{36}))?\/?$/);
if (route) {
  byId('home').hidden = true;
  byId('replay').hidden = false;
  setup(route[1]);
}

async function setup(id) {
  let player, bytes, generation = 0, publishing = false;
  const viewport = byId('replay-viewport');
  const fullscreen = byId('fullscreen');
  const fullscreenStatus = byId('fullscreen-status');
  const updateFullscreen = () => {
    const active = document.fullscreenElement === viewport;
    fullscreen.textContent = active ? 'Quitter le plein écran' : 'Plein écran';
    fullscreen.setAttribute('aria-pressed', String(active));
  };
  document.addEventListener('fullscreenchange', updateFullscreen);
  fullscreen.onclick = async () => {
    fullscreenStatus.hidden = true;
    try {
      if (document.fullscreenElement === viewport) await document.exitFullscreen();
      else await viewport.requestFullscreen();
    } catch {
      fullscreenStatus.textContent = 'Le plein écran est indisponible dans ce navigateur.';
      fullscreenStatus.hidden = false;
    }
  };
  const consent = byId('consent'), publish = byId('publish'), link = byId('link');
  const updatePublish = () => { publish.disabled = !bytes || !consent.checked || publishing; };
  consent.onchange = updatePublish;

  async function load(source, local) {
    const current = ++generation;
    status('Chargement du replay…');
    try {
      const file = await source();
      const data = await decodeReplay(file);
      const {createPlayer} = await import('./player.js');
      if (current !== generation) return;
      resetReference();
      player?.dispose();
      player = null;
      byId('player').hidden = false;
      player = createPlayer(data);
      bytes = local ? file : null;
      consent.checked = false;
      byId('consentLabel').hidden = publish.hidden = !local;
      link.hidden = true;
      status(data.truncated ? 'Cet enregistrement est tronqué.' : '');
      updatePublish();
    } catch (error) {
      if (current !== generation) return;
      if (!player) byId('player').hidden = true;
      status(error instanceof RangeError ? 'Archive BridgeTap tronquée ou invalide.' : error.message);
    }
  }

  byId('file').onchange = event => {
    const file = event.target.files[0];
    if (file) load(async () => {
      if (file.size > 10 * 1024 ** 2) throw new Error('Archive limitée à 10 Mio.');
      return new Uint8Array(await file.arrayBuffer());
    }, true);
  };
  const referenceInput = byId('reference-file');
  const referenceStatus = byId('reference-status');
  const removeReference = byId('remove-reference');
  let referenceRequest = 0;
  function resetReference() {
    referenceRequest++;
    referenceInput.value = '';
    referenceStatus.textContent = '';
    byId('comparison-results').hidden = removeReference.hidden = true;
  }
  removeReference.onclick = () => {
    resetReference();
    player?.setReference(null);
  };
  referenceInput.onchange = async () => {
    const file = referenceInput.files[0];
    const target = player;
    const request = ++referenceRequest;
    if (!file || !target) return;
    referenceStatus.textContent = 'Chargement du replay B…';
    try {
      if (file.size > 10 * 1024 ** 2) throw new Error('Archive limitée à 10 Mio.');
      const data = await decodeReplay(new Uint8Array(await file.arrayBuffer()));
      if (request !== referenceRequest || player !== target) return;
      target.setReference(data);
      removeReference.hidden = false;
      referenceStatus.textContent = data.truncated ? 'Le replay B est tronqué.' : '';
    } catch (error) {
      if (request === referenceRequest && player === target) {
        referenceStatus.textContent = error instanceof RangeError ? 'Archive B invalide.' : error.message;
      }
    }
  };
  publish.onclick = async () => {
    const current = generation;
    publishing = true;
    updatePublish();
    status('Publication du replay…');
    try {
      const response = await fetch('/api/replay', {
        method: 'POST', headers: {'Content-Type': 'application/octet-stream'}, body: bytes
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.id) throw new Error(result.error || 'Publication indisponible.');
      if (current !== generation) return;
      link.href = '/replay/' + result.id;
      link.textContent = link.href;
      link.hidden = false;
      status('Replay publié. Tu peux partager ce lien.');
    } catch (error) {
      if (current === generation) status(error.message);
    } finally {
      publishing = false;
      updatePublish();
    }
  };
  if (id) await load(async () => {
    const response = await fetch('/api/replay?id=' + id);
    if (!response.ok) throw new Error(response.status === 404 ? 'Replay introuvable.' : 'Replay indisponible.');
    return new Uint8Array(await response.arrayBuffer());
  }, false);
}
