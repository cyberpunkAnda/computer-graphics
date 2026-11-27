# Project proposal: Neon Oracle

Computer Graphics 2026/27, final project (three.js + Vite). Individual project.

## 1. Concept

A rain-soaked cyberpunk plaza at night, ringed by towers and open to a full 360° orbit view. At its centre is the booth of **Madame Vesper**, a fortune teller who is deliberately wrong: mismatched black eyes that never blink, a third eye, and a head that turns to follow the camera. Two ordinary cyberpunk visitors, a guy and a girl, walk in from the street and stop at her counter.

Three tarot cards float over the counter. The user hovers a card (it lifts and glitches) and clicks it (it flips). Each reveal raises a "dread" value that makes the whole scene decay: the light turns red, the fog thickens, the teller leans closer, and the picture glitches. The theme is **cyberpunk horror**.

## 2. Scope

**In scope:** one plaza, one booth, three characters, three interactive cards, a six-card horror deck, procedural sound.
**Out of scope:** real astrology calculation, user text input, multiple scenes, physics.

## 3. Where each required technique lives

| # | Technique | What it is in this scene | Files |
|---|---|---|---|
| 1 | Lighting | Four light types (see section 4). Shadows from the moon and the booth lamp. | `src/scene/lights.js`, `src/core/setup.js` |
| 2 | Colour | sRGB output, ACES filmic tone mapping, colour textures flagged `SRGBColorSpace`, data textures left linear. HDR render target, tone mapped once in `OutputPass`. | `src/core/setup.js`, `src/scene/textures.js` |
| 3 | Textures | Wet asphalt with a colour map, normal map and roughness map, `RepeatWrapping`, mipmaps and max anisotropy. Also a facade map and an emissive window map for the towers. | `src/scene/textures.js`, `src/scene/ground.js`, `src/scene/city.js` |
| 4 | PBR materials | Asphalt, brushed steel (metalness 0.85), wood, glass jars, tower concrete, jacket cloth, chrome cyber-arm, emissive neon. Environment map built with `PMREMGenerator`. | `src/scene/environment.js`, `booth.js`, `humans.js`, `ground.js` |
| 5 | Shader | `ShaderMaterial` for the crystal orb: vertex displacement along the normal by animated noise, and a colour that swirls over time (uniforms `uTime`, `uAmplitude`, `uColorA/B`; varyings `vNormal`, `vViewPos`, `vNoise`). Additional shaders: card, light shaft, CRT, film post pass. | `src/shaders/orb.vert`, `orb.frag`, `card.vert`, `card.frag`, `beam.*`, `post.js` |
| 6 | Animation | Delta time from `THREE.Timer`, clamped to 0.1 s so a returning tab does not jump. Walk-in uses `easeOutCubic`, card flips use `easeInOutCubic`, hover, head tracking and dread use exponential damping (`damp`). Smoke, rain and flicker are time-based. | `src/main.js`, `src/animation/easing.js`, `src/scene/cards.js`, `fx.js` |
| 7 | Interaction | `Raycaster` picking: mouse to NDC, `intersectObjects`, closest hit. Hover lifts the card with a red rim, click flips it. `OrbitControls` for the 360° view. On-screen hint, resize handling, keys `A` and `R`. | `src/interaction/picker.js`, `src/scene/cards.js`, `src/core/setup.js` |
| + | Integration | One coherent scene; no console errors or warnings. | whole project |

## 4. Light plan

| Light type | Count | Colour | Where | Purpose | Shadows |
|---|---|---|---|---|---|
| Hemisphere (ambient) | 1 | violet sky, near-black ground | whole scene | stops shadows going pure black, gives the towers a readable shape | no |
| Directional | 1 | cold blue "moon" | high, from the left | main shadow caster for the plaza: characters, booth, props | yes, 2048 map, shadow camera ±13 m |
| Spot | 1 | sickly green | under the booth roof, aimed at the visitors | key light on the visitors, source of the visible light shaft | yes, 1024 map |
| Point | 7 | pink, cyan, violet, green | three large fills around the plaza, plus two near the booth (violet interior, green orb) and two neon accents | colour the towers and wet ground; flicker like faulty neon | no (cost) |
| Point (dynamic) | 1 | red | follows the hovered card | visible hover feedback on the booth | no |

Every light is driven by `lights.update` and `lights.setState`: flicker with a dropout, a red tint that grows with dread, and a blackout multiplier for the scare.

**Shadow settings to explain:** the directional shadow camera is tightened to the plaza so the 2048 texels are not spread over the whole city. `bias` and `normalBias` are set to avoid shadow acne.

## 5. Interaction design

1. The two visitors walk in over 7 seconds.
2. Three cards are dealt face-down out of the orb.
3. Hover: lift, ripple, red rim, glitch, red light, whisper sound.
4. Click: flip, then jolt (blackout and flicker, red flash, screen tear, camera shake, stinger sound) and the omen text appears.
5. Dread rises 0 → 1/3 → 2/3 → 1. After the third card, the spread is closed.
6. `R` deals a new reading, `A` toggles auto-rotate.

## 6. Assets and licences

All geometry, textures, card art and sounds are generated in code, so there are no external asset licences yet. Libraries: three.js and its add-ons (MIT), Vite (MIT).
**Planned upgrade:** replace the two primitive visitors with rigged CC0 models (Quaternius or Kenney) and credit them in the README.

## 7. Milestones

1. Environment: ground, towers, fog, sky, post-processing. *(done)*
2. Booth, fortune teller, visitors, smoke and rain. *(done)*
3. Cards, picker, dread system, sound. *(done)*
4. Replace placeholder characters, measure FPS on a lab computer, fix any shadow or console problems.
5. README, `AI-USE.md`, clean-up of dev-only code and unused dependencies, final check from a clean clone.

## 8. Risks

| Risk | Plan |
|---|---|
| Many draw calls (about 900 in a test frame) could drop below 60 FPS on lab machines | measure early; merge tower meshes or lower the pixel ratio if needed |
| Placeholder characters look toy-like | swap in CC0 models |
| Code I cannot explain at the demo counts as not implemented | each module has a short explanation in the README; practise the questions in the rubric |

## 9. AI-use plan

Tool: Claude Code. For each major part (shaders, picker, post-processing, card art) the `AI-USE.md` entry will record what I used it for, what I verified by changing values, what I changed or rejected, and what I learned. Real mistakes already found and fixed so far:

- `PCFSoftShadowMap` was suggested but has been removed in the installed three.js version (console warning). Replaced with `PCFShadowMap`.
- `Object.assign(mesh, { position })` threw an error because `position` is read-only. Replaced with `position.set(...)`.
- 4× MSAA on the composer target turned the whole frame black once the bloom pass was added. Replaced it with an SMAA pass.
- The first lighting pass was blown out (bloom threshold and neon intensity too high). Tuned exposure, bloom and emissive values.
- Signs rendered double-sided showed mirrored text from behind. Made them single-sided.
