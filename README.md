# Documentation Le Commis (Mintlify)

Documentation développeur de l'API, des redirections d'assets et des webhooks Le Commis.

## Développement local

```bash
npm i -g mint        # CLI Mintlify
mint dev             # http://localhost:3000
```

## Structure

| Dossier | Contenu |
|---|---|
| `docs.json` | Configuration Mintlify (navigation, thème, couleurs, onglet API Reference). |
| `introduction.mdx`, `quickstart.mdx`, `changelog.mdx`, `roadmap.mdx` | Le groupe « Démarrer ». |
| `guides/` | Un parcours de bout en bout par lecteur : tenir un site à jour, publier depuis un outil. |
| `api/` | L'API par ressource. Les bases communes (clés, erreurs, quotas, langues), puis une page par ressource ; une ressource devient un sous-dossier dès qu'elle a deux pages (`menus/`, `posts/`, `webhooks/`). |
| `assistant/` | L'onglet « MCP » : le serveur MCP, brancher un client, la liste des outils. |
| `snippets/` | Extraits inclus dans plusieurs pages (le parcours d'écran pour créer une clé). |
| `examples/` | Scripts d'exemple, repris dans les guides. |
| `api-reference/openapi.yaml` | **Copie synchronisée** depuis le repo de l'app (`openapi/v1/openapi.yaml`). Ne pas éditer à la main. |

## Source OpenAPI

`api-reference/openapi.yaml` est une **copie** : la source de vérité est `openapi/v1/openapi.yaml` dans le repo de l'app, **générée par Rswag** — jamais éditée à la main.

Régénérer (dans le repo de l'app) après un changement de l'API :

```bash
PATTERN="spec/requests/api/**/*_spec.rb" RAILS_ENV=test SWAGGER_DRY_RUN=0 bin/rails rswag:specs:swaggerize
```

La GitHub Action `sync-openapi.yml` (dans le repo de l'app) pousse automatiquement la spec dans ce repo (`api-reference/openapi.yaml`) à chaque push sur `master` qui touche la spec.

## Déploiement

La doc est déployée par la **Mintlify GitHub App** (content directory à la racine du repo) : tout push sur `master` met la doc en ligne.
