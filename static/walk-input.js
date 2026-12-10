// Units are normalized input, seconds. Release always stops in the same frame.
export function stepWalkInput(state, x, y, dt) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x,y) < 0.08) {
    state.x=state.y=0; return state;
  }
  const length=Math.max(1,Math.hypot(x,y));x/=length;y/=length;
  const blend=1-Math.exp(-20*Math.max(0,Math.min(0.05,dt)));
  state.x+=(x-state.x)*blend;state.y+=(y-state.y)*blend;
  return state;
}
