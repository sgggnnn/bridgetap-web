# BridgeTap Web

Website for the [BridgeTap mod](https://github.com/sgggnnn/bridgetap) for Minecraft 1.8.9. The 3D player opens `.btreplay` files and lets you compare two runs on the same timeline.

## Run locally

With Node.js 24:

```sh
npm ci
npm run dev
```

Open `/replay` to watch a local file. Run `npm run build` to build the site into `dist`.

## Deploy on Vercel

1. Import this repository into Vercel. Use the repository root as the **Root Directory**. Vercel picks up the Vite configuration from `vercel.json`.
2. Connect a **private Vercel Blob** store to the project. The publishing API uses `BLOB_READ_WRITE_TOKEN`.
3. The in-game Publish button currently uses [bridgetap-web.vercel.app](https://bridgetap-web.vercel.app). If you change the public URL, update the mod’s publishing endpoint too.

Published replays get a URL at `/replay/<id>`. Anyone with the link can watch the replay. The API accepts `.btreplay` archives up to 4 MiB.

BridgeTap code is licensed under [GPL-3.0-only](LICENSE). Textures from the 1.14 Default Textures for 1.8 pack and third-party libraries retain their respective rights and licenses.
