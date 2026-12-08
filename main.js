import {decodeReplay} from './replay.js';

const byId = id => document.getElementById(id);
const status = message => { byId('status').textContent = message; };
const MAX_PUBLISH_SIZE = 4 * 1024 ** 2;
const REPLAY_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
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
    fullscreen.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
    fullscreen.setAttribute('aria-pressed', String(active));
  };
  document.addEventListener('fullscreenchange', updateFullscreen);
  fullscreen.onclick = async () => {
    fullscreenStatus.hidden = true;
    try {
      if (document.fullscreenElement === viewport) await document.exitFullscreen();
      else await viewport.requestFullscreen();
    } catch {
      fullscreenStatus.textContent = 'Fullscreen is unavailable in this browser.';
      fullscreenStatus.hidden = false;
    }
  };
  const consent = byId('consent'), publish = byId('publish'), link = byId('link');
  const publishStatus = byId('publish-status');
  const showPublishStatus = message => {
    publishStatus.textContent = message;
    publishStatus.hidden = !message;
  };
  const updatePublish = () => {
    publish.disabled = !bytes || bytes.length > MAX_PUBLISH_SIZE || !consent.checked || publishing;
    publish.textContent = publishing ? 'Publishing…' : 'Publish replay';
  };
  function explainPublish() {
    showPublishStatus(!bytes ? '' : bytes.length > MAX_PUBLISH_SIZE
      ? 'This file can be played locally, but published replays must be 4 MiB or smaller.'
      : !consent.checked ? 'Confirm that anyone with the link can access this replay to enable publishing.' : '');
    updatePublish();
  }
  consent.onchange = explainPublish;

  async function load(source, local) {
    const current = ++generation;
    status('Loading replay…');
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
      status(data.truncated ? 'This recording is incomplete.' : '');
      explainPublish();
    } catch (error) {
      if (current !== generation) return;
      if (!player) byId('player').hidden = true;
      status(error instanceof RangeError ? 'Incomplete or invalid BridgeTap archive.' : error.message);
    }
  }

  byId('file').onchange = event => {
    const file = event.target.files[0];
    if (file) load(async () => {
      if (file.size > 10 * 1024 ** 2) throw new Error('Replay archives must be 10 MiB or smaller.');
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
    referenceStatus.textContent = 'Loading replay B…';
    try {
      if (file.size > 10 * 1024 ** 2) throw new Error('Replay archives must be 10 MiB or smaller.');
      const data = await decodeReplay(new Uint8Array(await file.arrayBuffer()));
      if (request !== referenceRequest || player !== target) return;
      target.setReference(data);
      removeReference.hidden = false;
      referenceStatus.textContent = data.truncated ? 'Replay B is incomplete.' : '';
    } catch (error) {
      if (request === referenceRequest && player === target) {
        referenceStatus.textContent = error instanceof RangeError ? 'Invalid replay B archive.' : error.message;
      }
    }
  };
  publish.onclick = async () => {
    const current = generation;
    publishing = true;
    updatePublish();
    showPublishStatus('Uploading replay…');
    try {
      const response = await fetch('/api/replay', {
        method: 'POST',
        headers: {'Content-Type': 'application/octet-stream'},
        body: bytes,
        signal: AbortSignal.timeout(30000)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !REPLAY_ID.test(result.id ?? '')) {
        const notDeployed = response.status === 404 || response.status === 405 || response.ok;
        throw new Error(result.error || (notDeployed ? 'The publishing API is unavailable on this site.' :
          response.status === 413 ? 'Published replays must be 4 MiB or smaller.' :
          'Publishing failed (HTTP ' + response.status + ').'));
      }
      if (current !== generation) return;
      link.href = '/replay/' + result.id;
      link.textContent = link.href;
      link.hidden = false;
      showPublishStatus('Replay published. Share this link with your friends.');
    } catch (error) {
      if (current === generation) showPublishStatus(error.name === 'TimeoutError'
        ? 'The upload timed out. Check your connection and try again.' : error.message);
    } finally {
      publishing = false;
      updatePublish();
    }
  };
  if (id) await load(async () => {
    const response = await fetch('/api/replay?id=' + id);
    if (!response.ok) throw new Error(response.status === 404 ? 'Replay not found.' : 'Replay is unavailable.');
    return new Uint8Array(await response.arrayBuffer());
  }, false);
}
