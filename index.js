/**
 * dsh-answer-anchor — Host half.
 *
 * Deliberately empty, but the shape is not optional: the package must be an ESM
 * loader row with `export function apply()` so the loader instantiates a fiber.
 * A CommonJS `module.exports = { name }` shape leaves the row `fiberPhase: null`
 * (silently), the client-modules scan then never sees this package, and the
 * browser half never runs.
 *
 * All behaviour lives in `client.js`; see README.md.
 */

export const name = 'answer-anchor'

export function apply() {
  // No Host-side state. The plugin is a browser-only scroll policy.
}
