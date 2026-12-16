# CMFI Douala — Site V5 (Next.js + Ghost)

Portail d'actualités de la **Communauté Missionnaire Chrétienne Internationale de Douala**
([cmfidouala.com](https://cmfidouala.com)). Le contenu éditorial est géré dans **Ghost** (CMS headless),
le site public est une application **Next.js 16** qui consomme la Content API de Ghost.

## Architecture

```
cmfidouala.com          Next.js 16 (Hostinger Node.js, déploiement Git)
   │  Content API (lecture, ISR 60 s)
   ▼
cms.cmfidouala.com      Ghost 6 + MySQL 8 (Docker sur le VPS, nginx + Let's Encrypt)
   └── /ghost           interface d'administration (articles, tags, pages, médias)
```

## Démarrage local

```bash
npm install
cp .env.example .env.local   # renseigner GHOST_CONTENT_API_KEY
npm run dev                  # http://localhost:3000
```

Sans clé (ou si l'API est injoignable), la page d'accueil affiche le contenu de démonstration
de `lib/constants.ts` — pratique pour le développement UI.

### Variables d'environnement

| Variable | Fichier | Rôle |
|---|---|---|
| `GHOST_API_URL` | `.env.local` | URL de Ghost (`https://cms.cmfidouala.com`) |
| `GHOST_CONTENT_API_KEY` | `.env.local` | Clé Content API (intégration « Site V5 » dans Ghost) |
| `GHOST_ADMIN_API_KEY` | `.env.migration` | Clé Admin API — **scripts de migration uniquement** |

Les clés se créent dans Ghost : **Paramètres → Intégrations → Add custom integration**.

## Modèle de contenu Ghost

| Section du site | Source Ghost |
|---|---|
| Hero « À la une » | dernier post marqué **Featured** (sinon dernier post) |
| Ticker « En continue » | 5 derniers posts |
| Notre Sélection | posts tagués `selection` |
| À voir | posts tagués `videos` (embed YouTube dans le contenu) |
| Ministère des jeunes | posts tagués `mouvementdesjeunes` |
| Départements | tags publics Ghost |
| Compilations | tags publics avec image et ≥ 2 articles |
| Témoignages | posts tagués `temoignages` |
| Santé | posts tagués `sante` |
| Qui sommes-nous, CGU, contact… | pages Ghost servies par `/page/[slug]` |

Routes : `/article/[slug]`, `/rubrique/[slug]` (archives + pagination), `/page/[slug]`.

## Migration du contenu historique

Les scripts dans `scripts/migration/` exportent l'ancien site PHP et importent vers Ghost :

```bash
python scripts/migration/scrape_site.py    # export public -> migration/
python scripts/migration/import_ghost.py   # migration/ -> Ghost (idempotent)
```

`migration/` et `.env.migration` ne sont pas versionnés (voir `.gitignore`).

## Déploiement

- **Site** : app Next.js sur le **VPS** (69.62.126.153) — Node 24, service systemd `cmfi-web`
  sur `127.0.0.1:3010`, nginx en reverse proxy + TLS pour `cmfidouala.com` / `www`.
  Mise à jour : `/opt/cmfi-web/deploy.sh` (git pull master, npm ci, build, restart).
  La preview `v5.cmfidouala.com` tourne sur Hostinger (branche `feat/ghost-cms`).
- **Ghost** : `docker compose` dans `/opt/ghost` sur le VPS (conteneur `ghost:6-alpine` + `mysql:8.0`),
  reverse-proxy nginx avec TLS. Sauvegardes : volumes Docker + dumps MySQL réguliers.

## PWA & notifications Web Push

- **PWA** : `public/manifest.webmanifest` (icônes dans `public/icons/`), `public/sw.js`
  (cache des ressources statiques, page hors-ligne `public/offline.html`, gestion des notifications)
  enregistré par `app/components/SWRegister.tsx`.
- **Push** : popup d'invitation (`app/components/PushPrompt.tsx`) affiché à chaque visite tant que
  les notifications ne sont pas acceptées → abonnement stocké dans la table MySQL `push_subscriptions`
  (routes `/api/push/subscribe`, `/api/push/unsubscribe`).
- **Envoi temps réel** : webhook Ghost `post.published` → `POST /api/push/notify?token=<PUSH_WEBHOOK_SECRET>`
  qui diffuse la notification à tous les abonnés via `web-push` (VAPID) et supprime les abonnements expirés.
- Variables : `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_WEBHOOK_SECRET`
  (voir `.env.example`). La clé publique est intégrée au build → reconstruire après modification.

## Traduction automatique fr → en

- **LibreTranslate auto-hébergé** sur le VPS (`/opt/libretranslate`, Docker, port interne `127.0.0.1:5001`,
  modèles fr/en uniquement, 2 Go de RAM max).
- `lib/translate.ts` : appel `POST /translate` (texte ou HTML, balises préservées) + **cache MySQL**
  (table `translations`, clé = empreinte sha256 du texte) ; repli silencieux sur le français si indisponible.
- `lib/localize.ts` : localisation des posts/pages/tags pour la locale `en` (titre, contenu HTML,
  extraits, métadonnées, listes en lot). En `fr`, aucun appel.
- Variables : `LIBRETRANSLATE_URL` (défaut `http://127.0.0.1:5001`), `LIBRETRANSLATE_API_KEY` (option).

## Écouter l'article (synthèse vocale Piper)

- **Barre « Écouter l'article »** sous l'en-tête des articles (`app/components/blog/ListenPlayer.tsx`), audio servi par
  `GET /api/audio/[locale]/[slug]` (Range supporté) ; disponibles en **fr** et **en** (texte traduit).
- **Moteur** : [Piper](https://github.com/OHF-Voice/piper1-gpl) (`piper-tts`, GPL-3.0) tourne sur le CPU du VPS dans
  `/opt/piper/venv`, synthèse → MP3 64 kbps via `lameenc` (`scripts/audio/piper_synth.py`). Voix :
  `fr_FR-siwis-medium` (CC-BY 4.0 — crédit SIWIS, Université d'Édimbourg) et `en_GB-cori-high` (domaine public),
  modèles `rhasspy/piper-voices` dans `/opt/piper/voices`.
- **Cache disque** : `$AUDIO_DIR/{locale}/{slug}.{hash}.mp3` (défaut `./audio` en local) ; l'audio est généré à la
  première demande (file unique, ~80 s d'attente max puis `503 + Retry-After` — la génération continue en fond).
- **Préchauffage** (VPS, en tâche de fond) : `python3 scripts/audio/prewarm.py --lang both` (réessaie sur 503).
- Variables : `AUDIO_DIR`, `PIPER_PYTHON`, `PIPER_SYNTH`, `PIPER_VOICE_FR`, `PIPER_VOICE_EN`, `AUDIO_WAIT_MS`,
  `AUDIO_GEN_TIMEOUT_MS` (voir `.env.example`). Sans Piper installé, le lecteur ne s'affiche pas.
- **Dev Windows sans Piper** : `PIPER_SYNTH=scripts/audio/stub_synth.py` + `PIPER_PYTHON=<chemin python>` (le stub
  fabrique un MP3 de test via `ffmpeg`).
