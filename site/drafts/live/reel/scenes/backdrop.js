// A shot that is only the film's backdrop: the presenter window (reel.js) carries it, e.g. the welcome.
export const meta = { id: 'backdrop', title: 'Backdrop only' };
export async function create() { return { render() {}, dispose() {} }; }
