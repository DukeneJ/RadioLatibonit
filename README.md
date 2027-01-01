# Radio Latibonit 91.1 FM

Website in French (`/fr`) and Haitian Creole (`/ht`). Built with Next.js, React, TypeScript and Tailwind CSS.

## Run it on your computer

Requires Node.js 20.9 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. The first run downloads the logo and photos from the current website into `public/images`. Commit those files to GitHub, so the new site no longer depends on the old one.

## Put it on GitHub

Create an empty repository on GitHub, then, in this folder:

```
git init -b main
git add .
git commit -m "Radio Latibonit website"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

Before pushing, check that `public/images` holds 8 images.

## Deploy on Hostinger

1. In hPanel, add a website and choose the Node.js web app option.
2. Import the GitHub repository and choose the `main` branch.
3. Framework: Next.js. Node version: 22. Build command: `npm run build`. Start command: `npm start`.
4. Test the temporary address, then connect `radiolatibonit.com`.

Each push to `main` then publishes the site again. No environment variables are needed.

## Change the content

| What | File |
| --- | --- |
| Program schedule | `src/content/programmes.ts` |
| Phones, email, address, stream, team | `src/content/station.ts` |
| French text | `src/content/fr.ts` |
| Creole text | `src/content/ht.ts` |
| Photos and logo | `public/images` (keep the same file names) |

Program times use Haiti time. Once programs are added, the site shows what is on air now.
