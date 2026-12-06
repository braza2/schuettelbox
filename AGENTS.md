# Schüttelbox project guide

- Keep the runtime static and dependency-free. Use semantic German HTML, CSS, vanilla ES modules, and SVG. Keep application URLs relative to support project-path deployment.
- Keep the engine independent of the DOM. Support 1–20 balls and 2 or 3 chambers. Enumerate ordered weak compositions including zeros. Present one permutation per round without replacement. Preserve equal probability among admissible orders at the round boundary.
- Keep animation presentational. Each accepted shake advances once. Revealing or covering changes the display only. Progress counts presentations, including the initial tuple. Honor reduced motion and keyboard use.
- Validate versioned session data before use. Preserve permutation, position, round, and the seeded generator state across reloads. Keep storage failures recoverable.
- Update the cache version when shipping changed shell assets. Keep the service worker and the static publish list in sync. Preserve the MIT license.
- Run `npm test`, `npm run validate`, and `npm run test:browser` with Node 24 and Playwright Chromium. Check the mobile and desktop screenshots for visual changes. Verify offline reload and project-subpath behavior when changing assets, caching, or navigation.
