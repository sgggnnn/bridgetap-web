# BridgeTap Web

Site en français du [mod BridgeTap](https://github.com/sgggnnn/bridgetap) pour Minecraft 1.8.9. Le lecteur ouvre les fichiers `.btreplay`, affiche les replays en 3D et permet de comparer deux runs sur la même timeline.

## Lancer le site en local

Avec Node.js 24 :

```sh
npm ci
npm run dev
```

Ouvre la page `/replay` pour lire un fichier local. La commande `npm run build` produit le site dans `dist`.

## Déployer sur Vercel

1. Importe ce dépôt dans Vercel avec la racine du dépôt comme **Root Directory**. Vercel utilise la configuration Vite dans `vercel.json`.
2. Crée un stockage **Vercel Blob privé** et connecte-le au projet. La fonction de publication utilise la variable `BLOB_READ_WRITE_TOKEN`.
3. Associe `bridgetap.com` au projet pour que le bouton de publication du mod puisse l'utiliser.

Un replay publié reçoit une adresse `/replay/<id>`. Toute personne qui possède le lien peut lire le fichier. La publication accepte les archives `.btreplay` jusqu’à 4 Mio.

Le code BridgeTap est sous licence [GPL-3.0-only](LICENSE). Les textures issues du pack « 1.14 Default Textures for 1.8 » et les bibliothèques tierces conservent leurs droits respectifs.
