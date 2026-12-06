# Notes

## Create Vue + Vite Project with Tailwind CSS 3

https://v3.tailwindcss.com/docs/guides/vite#vue

npm create vite@latest . -- --template vue

npm install -D tailwindcss@3 postcss autoprefixer

npx tailwindcss init -p

## Add PrimeVue as a UI Component Library

https://primevue.org/vite

`npm install primevue @primeuix/themes`

https://primevue.org/autoimport/

`npm i unplugin-vue-components -D`

`npm i @primevue/auto-import-resolver -D`

https://primevue.org/icons/

`npm install primeicons`

https://primevue.org/tailwind/

`npm i tailwindcss-primeui`

## Hosting

Served from Cloudflare Workers Static Assets (`wrangler.jsonc` at the repo root) on `vnetsize.com` and `www.vnetsize.com`.

`.github/workflows/deploy.yml` builds `frontend/` and runs `wrangler deploy` on every push to `main` that touches the site. It needs the repository secrets `CLOUDFLARE_API_TOKEN` ("Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID`.

Local run of the production build:

cd frontend && npm run build && cd .. && npx wrangler dev

Preview a build without touching the live site:

npx wrangler versions upload
