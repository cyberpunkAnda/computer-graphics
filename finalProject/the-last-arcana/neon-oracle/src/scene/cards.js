import * as THREE from 'three';
import cardVert from '../shaders/card.vert?raw';
import cardFrag from '../shaders/card.frag?raw';
import { clamp01, damp, easeInOutCubic, easeOutCubic } from '../animation/easing.js';
import { createCardTextures, DECK } from './cardArt.js';

const CARD_WIDTH = 0.5;
const CARD_HEIGHT = 0.87;
const FLIP_SECONDS = 0.95;
const DEAL_SECONDS = 1.3;
const SLOTS = [
  { label: "PAST", x: -0.82 },
  { label: 'PRESENT', x: 0 },
  { label: "FUTURE", x: 0.82 },
];
const REST = new THREE.Vector3(0, 1.4, 2.15); // slot height and depth, in booth space

/**
 * Three tarot cards that hover over the counter. Each card is two shader planes (back and face)
 * on a flip pivot. Hovering lifts and glitches the card; clicking flips it with easing.
 * `onRevealed(card)` fires when a flip finishes.
 */
export function createCards(renderer, parent, dealFrom, onRevealed) {
  const textures = createCardTextures(renderer);
  const group = new THREE.Group();
  parent.add(group);

  const hoverLight = new THREE.PointLight(0xff1f3d, 0, 4, 2);
  group.add(hoverLight);

  const makeMaterial = (map) =>
    new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map }, uTime: { value: 0 }, uHover: { value: 0 }, uDread: { value: 0 } },
      vertexShader: cardVert,
      fragmentShader: cardFrag,
    });

  const cards = SLOTS.map((slot, index) => {
    const root = new THREE.Group();
    const pivot = new THREE.Group();
    const geometry = new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT, 12, 20);
    const front = new THREE.Mesh(geometry, makeMaterial(textures.faces[0]));
    const back = new THREE.Mesh(geometry, makeMaterial(textures.back));
    back.rotation.y = Math.PI; // the back plane faces away from the face plane
    pivot.add(front, back);
    root.add(pivot);
    group.add(root);

    const card = { slot, index, root, pivot, front, back, deck: 0, hover: 0, hovered: false, flip: 0, flipping: false, revealed: false, dealT: 0 };
    front.userData.card = card;
    back.userData.card = card;
    return card;
  });

  const materials = (card) => [card.front.material, card.back.material];

  /** Shuffle three distinct cards into the slots and deal them out from the orb again. */
  function deal() {
    const picks = [...DECK.keys()].sort(() => Math.random() - 0.5).slice(0, 3);
    cards.forEach((card, i) => {
      card.deck = picks[i];
      card.front.material.uniforms.uMap.value = textures.faces[picks[i]];
      Object.assign(card, { flip: 0, flipping: false, revealed: false, hovered: false, hover: 0, dealT: -(0.25 + i * 0.4) / DEAL_SECONDS });
      card.root.visible = false;
    });
  }
  deal();

  const target = new THREE.Vector3();
  return {
    deal,
    pickables: cards.flatMap((card) => [card.front, card.back]),
    get revealedCount() {
      return cards.filter((card) => card.revealed).length;
    },
    info: (card) => ({ slot: card.slot.label, name: DECK[card.deck].name, omen: DECK[card.deck].omen }),
    setHover(card) {
      for (const c of cards) c.hovered = c === card && !c.revealed;
    },
    /** Starts a flip. Returns false if the card is already open, mid-flip or not dealt yet. */
    reveal(card) {
      if (card.revealed || card.flipping || card.dealT < 1) return false;
      card.flipping = true;
      return true;
    },
    update(dt, elapsed, dread) {
      let lit = null;
      for (const card of cards) {
        card.dealT = Math.min(card.dealT + dt / DEAL_SECONDS, 1);
        card.root.visible = card.dealT > 0;
        const dealt = easeOutCubic(clamp01(card.dealT));

        card.hover += ((card.hovered ? 1 : 0) - card.hover) * damp(10, dt);

        if (card.flipping) {
          card.flip = Math.min(card.flip + dt / FLIP_SECONDS, 1);
          if (card.flip >= 1) {
            card.flipping = false;
            card.revealed = true;
            onRevealed(card);
          }
        }
        // 0 = back towards the viewer, 1 = face towards the viewer.
        card.pivot.rotation.y = Math.PI * (1 - easeInOutCubic(card.flip));

        const arc = Math.sin(Math.PI * card.flip); // lifts towards the viewer mid-flip
        const bob = Math.sin(elapsed * 1.1 + card.index * 2) * 0.025;
        const shake = dread * 0.006 * Math.sin(elapsed * 47 + card.index * 5);
        target.set(card.slot.x, REST.y, REST.z);
        card.root.position.lerpVectors(dealFrom, target, dealt);
        card.root.position.y += bob + card.hover * 0.06;
        card.root.position.z += card.hover * 0.12 + arc * 0.3;
        card.root.position.x += shake;
        card.root.rotation.set(-0.3 + arc * 0.1, -card.slot.x * 0.12, Math.sin(elapsed * 0.8 + card.index) * 0.03 + shake * 4);
        card.root.scale.setScalar(Math.max(dealt * (1 + card.hover * 0.07 + arc * 0.15), 0.001));

        for (const material of materials(card)) {
          material.uniforms.uTime.value = elapsed;
          material.uniforms.uHover.value = card.hover;
          material.uniforms.uDread.value = dread;
        }
        if (card.hover > 0.05) lit = card;
      }

      // One red light follows whichever card is hovered, so the booth is lit by it.
      if (lit) hoverLight.position.copy(lit.root.position).z += 0.35;
      hoverLight.intensity += ((lit ? 7 : 0) - hoverLight.intensity) * damp(8, dt);
    },
  };
}
