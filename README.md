# Fotimaxon Diamond

Emerald Luxury jewelry store website built with React and Vite, with a protected Express/PostgreSQL catalog API prepared for separate backend hosting.

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Render deployment settings

- Runtime: Static Site
- Build command: `npm install && npm run build`
- Publish directory: `dist`

The current Static Site is unchanged. The updated API-backed catalog must not be
released until an API, PostgreSQL and the frontend API URL are separately approved
and configured. Production never silently serves the development demo adapter.

See [catalog API and administrator setup](docs/catalog-api-setup.md) for the
Preview adapter, security model, required resources/secrets, migrations and safe
release sequence. The administrator screen follows the existing hash router:
`/#/admin`.

## Content to confirm before public launch

- Official logo artwork
- Product photography, names, materials and specifications
- Opening hours (the Vosiq Mirzo address has been supplied by the owner)
- Official phone, WhatsApp, Telegram and Instagram links
- Confirmed contact email and domain
- The large story visual uses a high-resolution Pexels image (Kunal Lakhotia, Pexels); catalog imagery remains illustrative until real product photos are supplied

Product cards currently serve as visual placeholders. Prices, technical specifications and availability are intentionally not invented.
