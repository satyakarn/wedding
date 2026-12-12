# Wedding RSVP site (letsdothis.satyakarn.com)

React page, with replies saved in Cloudflare D1 by Pages Functions. `/admin` is the guest list: add each family there, then send them their personal link.
The site, photos included, opens only from such a link.

## Try it on this machine

    npm run build
    npx wrangler d1 execute rsvp --local --file schema.sql
    echo 'LOCAL_ADMIN=1' > .dev.vars
    npx wrangler pages dev

Tests: `node --test test/*.test.js`

## Publish (first time)

1. `npx wrangler login`
2. `npx wrangler d1 create rsvp`, then put the printed id in `wrangler.toml` as `database_id`.
3. `npx wrangler d1 execute rsvp --remote --file schema.sql`
4. `npx wrangler pages project create letsdothis --production-branch main`
5. `npm run build`, then `npx wrangler pages deploy --branch main`
6. Cloudflare dashboard > Workers & Pages > letsdothis > Custom domains: add `letsdothis.satyakarn.com`.
7. Zero Trust > Access > Applications: add a self-hosted app for `letsdothis.satyakarn.com/admin`, allowing only your two email addresses.
   Put your team domain (`<team>.cloudflareaccess.com`) and the application's AUD tag in `wrangler.toml`, then repeat step 5.

Do not set `LOCAL_ADMIN` in Cloudflare.

## Invitation cards

`public/cards/1-beach-selfie.jpg` to `5-temple-fiesta.jpg` are what "Download invitation" serves. They carry the venue address, so they are not committed:
copy them into `public/cards/` before publishing, or the button will not work.

## Upgrading an older database

`npx wrangler d1 execute rsvp --remote --file migrations/002-adults-kids-meals.sql` (once, just before publishing this version).

## Later changes

`npm run build`, then `npx wrangler pages deploy --branch main`. Delete the replies after the wedding:
`npx wrangler d1 execute rsvp --remote --command "DELETE FROM replies; DELETE FROM invites"`
