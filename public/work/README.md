# Site media

- `start1.jpeg`, `start2.jpeg`, `start3.jpeg`: photos in the hero phone frames (start3 is the middle
  one, and also appears in About me).
- `<name>.mp4` + `<name>.jpg`: 12-second silent previews of the Instagram posts in "Selected work"
  (540×960, H.264), with a cover frame shown while each loads. They play muted, on a loop, only
  while on screen.

Cards without a clip show Instagram's embed preview instead: `skincare-2` (Instagram blocks
off-site playback) and `jewelry` (photo post).

Full-length source videos go in `media-originals/` at the project root, which git ignores.

To add or replace a clip, keep it short (~12 s), vertical 9:16, silent, and under ~1 MB.
