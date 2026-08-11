# Browser Image Zip

I want you to make this website exactly how it is. Exact same functionality where it compresses bulk images fully in your browser uses browser memory and compute so never leaves computer and costs nothing to run ever. Here is what you are identically copying make sure it compresses at the same rate so that literally to the human eye it looks the same but is why smaller files and then download saves as a .zip folder with all files and show the breakdown of the size before and after

This is the site ur duplicating

https://bulkimagecompressor.com

## Deploy to Cloudflare Pages

The build is pinned to the Cloudflare Pages target (`nitro: { preset: "cloudflare-pages" }` in `vite.config.ts`).

In the Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**, use:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `20` or newer (set env var `NODE_VERSION=20`) |

That's it — no `_redirects` file is needed. Routing is handled by the generated
`dist/_worker.js`, so deep links like `/privacy-policy` resolve correctly on refresh.

All image compression runs entirely in the visitor's browser, so there are no
server costs, no API keys, and no environment variables to configure.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
