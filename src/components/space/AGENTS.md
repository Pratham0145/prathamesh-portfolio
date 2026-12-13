# src/components/space

- Lighting is one shared Stage.tsx (glossy grid floor via three's Reflector, key and rim point lights, drei ContactShadows) that stands under whichever object is in sight, plus a Lightformer-only Environment in SpaceCanvas.tsx (no HDR files). Solid model parts use Lit/Gloss (models/Lit.tsx). Why: one extra pass at a time.
- The mirror and shadow passes draw only REFLECTED_LAYER; wrap a new object in Reflected.tsx. Why: never the stars or clouds.
- The effects pass does 4x MSAA, bloom and ACES tone mapping; without it (lite, or after a frame-rate drop) the renderer does both. Why: one look on every path.
