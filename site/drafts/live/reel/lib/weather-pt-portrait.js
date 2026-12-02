// Portrait (1080x1920, the vertical cut) settings shared by the two weather scenes (weather-pt s05, weather-map s06).
// The landscape film does not use this file: its handoff stays HANDOFF in weather-world.js.
// The camera keeps the landscape lens (fov 30) and stands further back to fit Portugal's height into the tall frame, so the
// fog is pushed back with it: the same 3.4 units in front of the target and 12 units deep as in the landscape film.

// The camera state weather-pt ends on and weather-map starts from in portrait: the whole country, centred under the
// presenter window (screen x ~530, y ~1110), starting to turn south.
export const HANDOFF_P = { lat: 39.3, d: 30, el: 46, az: -8, shift: -10, shy: 150 };

export function fogFor(scene, d) {
  if (!scene.fog) return;
  scene.fog.near = Math.max(12, d - 3.4); scene.fog.far = scene.fog.near + 12;
}
