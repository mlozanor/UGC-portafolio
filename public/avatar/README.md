# Avatar

Version 1, the illustration (default):

- `mariana.webp`: the full still picture, shown until the animation is ready and with reduced motion on.
- `art-head.webp`, `art-body.webp`, `art-eyes.webp`: its layers. `interactive.js` bends the head layer in
  WebGL so she turns, looks around and blinks. The phone display is transparent; a clip plays behind it.

Version 2, the pictures (add `?avatar=2` to the address):

- `photo-front.webp`, `photo-kiss.webp`: two cut-outs the page switches between.

The rest are the intro stickers and the projector. The clips on the phone are listed in `held` in
`src/site/interactive.js`. The projector's clips are listed in `data-reel` on `#showreel` in
`src/site/content.html`, and must also have a card in Selected work.
