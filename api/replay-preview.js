import {get} from '@vercel/blob';
import {decodeReplay} from '../replay.js';

const origin = 'https://bridgetap.vercel.app';
const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const escapes = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
const escape = text => text.replace(/[&<>"']/g, char => escapes[char]);

export default async function handler(req, res) {
  const {id} = req.query;
  if (typeof id !== 'string' || !idPattern.test(id)) return res.status(404).end();
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).end();

  try {
    const blob = await get('replays/' + id, {access:'private'});
    if (!blob || blob.statusCode !== 200) return res.status(404).end();
    const {summary, frames} = await decodeReplay(new Uint8Array(await new Response(blob.stream).arrayBuffer()));
    const duration = summary.time ?? (frames.length - 1) / 20;
    const outcome = summary.status === 'SUCCESS' ? 'Successful run' : summary.status === 'FAILED' ? 'Failed run' : 'Bridging replay';
    const jumps = summary.jumps === undefined ? null : summary.jumps + (summary.jumps === 1 ? ' jump' : ' jumps');
    const axis = ['X','Z'].includes(summary.axis) ? summary.axis + ' axis' : null;
    const title = outcome + ' · ' + duration.toFixed(2) + ' s';
    const description = [jumps, axis, 'Watch this interactive 3D replay in your browser.'].filter(Boolean).join(' · ');
    const url = origin + '/replay/' + id;
    const componentEmbed = JSON.stringify({component: {
      type: 17,
      accent_color: 0x70e8da,
      components: [
        {type: 10, content: '## BridgeTap · ' + title + '\n' + description},
        {type: 12, items: [{media: {url: origin + '/bridge.jpg'}, description: 'BridgeTap replay player'}]},
        {type: 1, components: [{type: 2, style: 5, label: 'Open 3D player', url}]}
      ]
    }});
    const tags = {
      'og:type':'website',
      'og:site_name':'BridgeTap',
      'og:title':title,
      'og:description':description,
      'og:url':url,
      'og:image':origin + '/bridge.jpg',
      'og:image:alt':'BridgeTap replay player'
    };
    const meta = Object.entries(tags).map(([property,value]) =>
      '<meta property="' + property + '" content="' + escape(value) + '">').join('\n');
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Cache-Control','public, max-age=300');
    return res.status(200).send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escape(title)} | BridgeTap</title>
${meta}
<script id="discord:component-embed" type="application/json">${componentEmbed}</script>
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#70e8da">
</head><body><a href="${escape(url)}">Watch the replay on BridgeTap</a></body></html>`);
  } catch (error) {
    console.error('Replay preview:', error.name);
    return res.status(502).end();
  }
}
