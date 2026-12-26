# Portfolio of Mohamed Yusuf

Next.js makes the pages. Sanity keeps the photos and posts, and gives the admin at `/admin`.
The finished site is plain files, so any host can serve it.

- `npm run dev` starts the site on this computer.
- `npm run check` checks the types, the admin and the finished build.
- `npm run import` copies the photos of `public/photos` into Sanity, once.

Without Sanity the site shows the photos in `public/photos`.

## The CV

The words are in `lib/cv.ts`. The site shows them like a post of the Journal, and the PDF is a print of the same page.
After a change, run `npm run cv`. It makes the PDF again.

## Connect Sanity

1. Sign in with `npx sanity login`.
2. Make a project with a public dataset named `production`.
3. Copy `.env.example` to `.env.local` and fill in the project ID. It is not a secret.
4. Run `npm run import`.
5. In the settings of the project, allow the address of the site under CORS origins, with credentials. Without this the admin cannot open there.

## Go online

The build reads Sanity one time. After you press Publish, the site must be built again: let a Sanity webhook start the build at the host.
Set the address of the site in `lib/config.ts`.
