# JCF Watcher

Bot de Telegram que avisa cuando se abre la convocatoria de **Jóvenes Construyendo el Futuro**, por estado.

Stack: Cloudflare Workers + KV + Telegram Bot API.

## Bot

[@joveneswatcher_bot](https://t.me/joveneswatcher_bot) — manda `/start` y elige tu estado.

## Worker desplegado

https://jcf-watcher.diego-lpz-dev1.workers.dev

- Cron: cada 5 minutos (`*/5 * * * *`)
- Webhook: `/telegram`

## Comandos útiles

```bash
npm run deploy        # redeploy
npm run tail          # ver logs en vivo
npm run seed:remote   # re-sembrar KV (fecha + snapshot de estados)
npm run typecheck     # verificar tipos
```

## KV (sembrado)

| Clave | Valor |
|---|---|
| `next_open_date` | `2026-08-01` (apertura de agosto) |
| `estado_snapshot` | snapshot de los 32 estados (todos cerrados) |

Tras cada ventana (día 11), el Worker actualiza `next_open_date` +2 meses automáticamente.

## Desarrollo local

```bash
cp .dev.vars.example .dev.vars   # pegar TELEGRAM_BOT_TOKEN
npm run dev
curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"  # simular cron
```

## Secretos

El token de Telegram vive en Cloudflare Secrets (`TELEGRAM_BOT_TOKEN`), no en el repo.
