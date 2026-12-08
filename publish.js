import {randomUUID} from 'node:crypto';
import {get, put} from '@vercel/blob';
import {decodeReplay} from './replay.js';

const limit = 4 * 1024 ** 2;

export async function handler(req, res) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({error: 'Publishing is unavailable because replay storage is not connected.'});
  try {
    if (req.method === 'GET') {
      const {id} = req.query;
      if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return res.status(404).end();
      const blob = await get('replays/' + id, {access: 'private'});
      if (!blob || blob.statusCode !== 200) return res.status(404).end();
      const bytes = Buffer.from(await new Response(blob.stream).arrayBuffer());
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.status(200).send(bytes);
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).end();
    }
    if (req.headers['content-type'] !== 'application/octet-stream') return res.status(415).end();
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) return res.status(413).json({error: 'Published replays must be 4 MiB or smaller.'});
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    try {
      await decodeReplay(bytes);
    } catch {
      return res.status(400).json({error: 'Invalid BridgeTap archive.'});
    }
    const id = randomUUID();
    await put('replays/' + id, bytes, {access: 'private', contentType: 'application/octet-stream'});
    return res.status(201).json({id});
  } catch (error) {
    console.error('Replay storage:', error.name);
    return res.status(502).json({error: 'Could not access replay storage.'});
  }
}
