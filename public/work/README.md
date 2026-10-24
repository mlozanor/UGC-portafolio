# Selected work media

Cards with a `<name>.mp4` here play it muted, on a loop, while on screen, with `<name>.jpg` as the
cover while it loads. The clips are 12-second silent previews of the Instagram posts (540×960, H.264).

Cards without a clip show Instagram's embed preview instead:
`skincare-2`, `wig-1`, `pokemon-2`, `pokemon-3` (Instagram blocks off-site playback, likely due to
licensed music) and `jewelry` (photo post).

Still needed: `wig-2.jpg` and `wig-3.jpg`, covers for the two Amazon wig videos (Amazon pages can't
be embedded). JPG, 9:16, ~540px wide. Adding `wig-2.mp4` / `wig-3.mp4` makes them play too, but
the card's HTML also needs a `<video class="clip">` like the other cards.

To add or replace a clip, keep it short (~12 s), vertical 9:16, silent, and under ~1 MB.
