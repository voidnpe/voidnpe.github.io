<p align="center">
  <img src="assets/icon.svg" width="96" height="96" alt="" />
</p>

<h1 align="center">voidnpe.github.io</h1>

<p align="center">
  <b>The home page of voidnpe: free software for Samsung TVs.</b>
</p>

<p align="center">
  <a href="https://github.com/voidnpe/voidnpe.github.io/actions"><img src="https://img.shields.io/github/deployments/voidnpe/voidnpe.github.io/github-pages?label=pages" alt="GitHub Pages deployment" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/voidnpe/voidnpe.github.io?label=licence" alt="Licence: MIT" /></a>
</p>

<p align="center">
  <a href="https://voidnpe.github.io/">Website</a> ·
  <a href="https://tizenshelf.github.io/tizenshelf/docs/security-model.html">How it stays safe</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

<p align="center">
  <img src="assets/og.png" width="800" alt="voidnpe: a teletext page 100 at dusk, with a striped sun over a neon grid." />
</p>

The home page of voidnpe, drawn as teletext page 100 on a TV at dusk (or at
dawn, in light mode). Type a page number (101, 102, 103, 199) or press R, G,
Y or B to jump, like a remote.

## Get started

The site is static files. Serve the folder and open it:

```sh
python3 -m http.server 8000
```

GitHub Pages publishes `main` at <https://voidnpe.github.io/>.

## How it is built

- `index.html` and `404.html`: all content and links, in plain HTML.
- `assets/p100.css`: the look, light and dark.
- `assets/p100.js`: the clock, the remote keys and the WebGL scene (one small
  fragment shader, no libraries).
- `assets/fonts/`: VT323 and a katakana subset of Noto Sans Mono CJK.

Without JavaScript or WebGL the page shows a still CSS scene and every link
still works. With reduced motion the scene stays still.

## How it stays safe

No cookies, no trackers and no third-party requests. A strict Content Security
Policy allows only the site's own script, style, font and images. The site only
links to the projects.

## Help and contributing

- Fixes to text or style: [CONTRIBUTING.md](CONTRIBUTING.md).
- Questions: [SUPPORT.md](SUPPORT.md).
- Vulnerabilities: report them privately, as [SECURITY.md](SECURITY.md) says.

## Licence and credits

MIT ([LICENSE](LICENSE)). Not affiliated with Samsung or NuvioMedia. VT323 and
Noto Sans Mono CJK are under the SIL Open Font License 1.1
(`assets/fonts/OFL.txt`).
