# The Last Arcana

An interactive three.js scene for the Computer Graphics 2026/27 final project: a dark fortune-teller scene built around tarot cards.

## Run it

```bash
npm install
npm run dev
```

## Project structure

```
index.html          page shell and on-screen controls hint
src/
  main.js           builds the scene and runs the animation loop
  style.css         page and hint styling
  core/
    renderer.js     renderer: shadows, sRGB output, tone mapping
    camera.js       camera, OrbitControls, window resize
  scene/
    lights.js       light rig (hemisphere, directional, point)
    ground.js       ground plane
    city.js         ring of cyberpunk towers: signs, LED strips, beacons, cables
    textures.js     procedural canvas textures (facade, windows, neon text)
public/
  tarot/            tarot card art (see Assets)
```

## Roadmap: where each graded technique will live

| # | Technique | Plan | Planned location | Status |
|---|---|---|---|---|
| 1 | Lighting | 3+ light types, shadows on the key lights | `scene/lights.js` | hemisphere + directional (shadows) + point done; spot light todo |
| 2 | Colour | sRGB output, chosen tone mapping, correct texture colour spaces | `core/renderer.js`, `scene/textures.js` | done (colour textures flagged sRGB) |
| 3 | Textures | colour map + normal map, wrapping, mipmaps, anisotropy | `scene/textures.js` | tower facade/window colour maps with repeat wrapping done; normal map + anisotropy todo |
| 4 | PBR materials | 3+ materials with roughness/metalness, PMREM environment map | `scene/environment.js` | basic standard materials only |
| 5 | Shader | own `ShaderMaterial`: vertex deformation + animated colour | `src/shaders/` | todo |
| 6 | Animation | delta time, easing, no jump on tab refocus | `main.js`, `animation/easing.js` | delta time + clamp done, easing todo |
| 7 | Interaction | Raycaster hover/click with visible feedback, camera controls | `interaction/picker.js` | camera controls done, picking todo |

## Design decisions

- Time is accumulated from a clamped delta (`MAX_FRAME_DELTA`) so animation speed does not depend on frame rate and does not jump when the tab regains focus.
- Each part of the scene is a function that returns an object (or a mesh), and `main.js` only wires them together.

## Assets and licences

- `public/tarot/neon_horror_tarot_cards.png`: sheet of tarot card faces and a card back. **Source and licence: fill in** (who or what made it, and under what terms).
- All other textures (facade, windows, neon signs) are generated in code.

Libraries: three.js (MIT), GSAP, Vite (MIT).
