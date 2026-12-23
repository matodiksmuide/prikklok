/**
 * Castle of Echoes ↔ Claude's world.
 *
 * Participation is voluntary. Results must stay separate from clock-in,
 * shifts, wages, and employee evaluations. Nothing here should pay out
 * for working longer.
 *
 * Profile: until a profile API exists, the hall uses visitor-local.
 * Companions: lampio, lotil, kwaki, inkra match the young Echo Isles ids.
 *   Ownership is not checked; the fixture offers all four.
 * Currency: gold lives only inside a run and is discarded with it.
 *   Do not write it to the staff ledger.
 * Entry: /castle. Return: "Back to the isles" goes to /.
 * Daily castle: seed is a hash of the UTC date on this device.
 *   Do not rank it until a server checks the seed, rules version, and
 *   a single submission. Private runs stay in localStorage.
 */
export const CASTLE_ADAPTER = {
  profileId: "visitor-local",
  companionIds: ["lampio", "lotil", "kwaki", "inkra"] as const,
  ledger: "none",
  dailyValidation: "local-only",
  saveKey: "echo-isles-castle-run",
  rules: 1,
} as const;
