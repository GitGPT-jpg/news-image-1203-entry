[![make.fun](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/GitGPT-jpg/news-image-1203-entry/rank.svg)](https://make.fun/bounty/news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/GitGPT-jpg/news-image-1203-entry/reward.svg)](https://make.fun/bounty/news-image-20261203)

# Thursday 3 December 2026 — the world in one image

A [make.fun](https://make.fun/bounty/news-image-20261203) bounty entry for
`news-image-20261203`: sum up the world news of Thursday 3 December 2026 in a
single picture.

`main.ts` (Node 22, standard library only) draws a newspaper front page
entirely in code — its own 5×7 bitmap font, its own rasteriser, its own PNG
encoder — and writes it to `$MAKEFUN_OUTPUT_DIR/entry.png` (default
`/output`). No photos, no downloads, no network; two runs write identical
bytes.

## The five stories on the page

All five were first reported on Thursday 3 December 2026:

1. **Beijing (lead)** — Kim Jong Un heads home after his first state visit
   to China in 44 years; Xi Jinping pledges closer economic ties.
2. **Washington** — The US Senate passes the Epstein-files bill and sends it
   to President Trump.
3. **Kyiv** — Ukraine appeals for more air defences as 60 Patriot
   interceptors await Pentagon approval.
4. **Damascus – Washington** — Trump authorises US military aid to Syria.
5. **Tallinn** — Estonia closes its border with Russia indefinitely.

The footer notes the India–New Zealand Test ending in a draw. Two famous
deaths reported that week (Warren Buffett, Michael Caine) are deliberately
left out: both happened on 1 December, not the 3rd.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png — 1024x1024 PNG, under the 1 MiB gate cap
```
