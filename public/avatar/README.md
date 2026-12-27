# 3D character

- `mariana.webp`: the full character, with a transparent phone display (the page plays a clip behind it).
- `head0`–`head4.webp`: 17 head angles each (viewer's left to right), from looking up (0) to down (4).
- `blink0`–`blink4.webp`: closed-eye patches for the same angles.
- The rest are the intro stickers and the projector.

Behaviour lives in `src/site/interactive.js`. The clips on her phone are listed in `held`; the
projector's clips are listed in `data-reel` on `#showreel` in `src/site/content.html`, and must also
have a card in Selected work.
