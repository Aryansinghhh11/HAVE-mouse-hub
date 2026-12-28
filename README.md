# HAVE Mouse Hub

Open `public/index.html` for the catalogue. Use Node.js 20 or newer for development. The project has no npm dependencies.

- `npm start` rebuilds the catalogue and serves a local preview on http://127.0.0.1:3000.
- `npm test` checks catalogue integrity, the retired host controls and read-only HTTP behavior.
- `npm run build` regenerates the two public catalogue files from `database.json`.

## Managing the catalogue

Open `tools/catalogue.html` directly on your computer. Choose an existing model or add one, save in the tab, then export the updated database. Keep a backup of your current database. Replace the root `database.json` with your export, place any new photos under `public/images`, and rebuild. The editor cannot send data or publish changes. Protect access to the repository and hosting account.

## Publishing the replacement

Replace the old project source with this complete folder, keeping the existing Git history. Remove the old submissions.json from the deployment. If there are real contact entries in your copy, keep them private. The original repository contained exposed credentials. Revoke those values anywhere they are still used and retire any old builds that still accept them. This version has no admin password, signing key, remote host profile, login, security log or write endpoint.

For Vercel use the included vercel.json, the project root, the Other framework preset, the build command `npm run build` and the output directory `public`. Deploy only the generated public directory on any other static host. Never publish the entire project folder as a static directory.

The contact form uses the existing FormSubmit recipient. It may need activation for a new domain. The site keeps no local copy of submissions. Email update requests open the visitor’s email app. The built-in guide is rule-based. Saved favourites stay in the current browser. Product photos, model specs, ratings and prices come from the original project. Several models share photographs. The pink hero is an illustration of a concept mouse.

## Gear guide

The Gear section in public/index.html lists headphones, in-ear monitors and keyboards. Update its retailer links and reference prices manually. The guide uses original category icons. It loads no retailer scripts or remote images. Mouse search, saved items and comparison apply only to the mouse collection.
