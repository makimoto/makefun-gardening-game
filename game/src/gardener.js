// gardener.js — the player character: movement and plot targeting.
// One job: move the gardener by keyboard or toward a clicked plot
// (arriving triggers the pending tend action), and pick which plot a
// Space/E press acts on — the closest one within reach, biased toward
// the way the gardener is facing.
export function makeGardener() {
  return { x: 331, y: 326, dx: 0, dy: -1, target: null, moving: false };
}

export function moveGardener(player, keys, delta) {
  let dx = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  let dy = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  if (dx || dy) player.target = null;
  const step = 190 * delta;
  if (player.target) {
    dx = player.target.x - player.x;
    dy = player.target.y - player.y;
    if (Math.hypot(dx, dy) <= step) {
      const { x, y, arrive } = player.target;
      player.x = x;
      player.y = y;
      player.target = null;
      player.moving = false;
      arrive();
      return;
    }
  }
  const length = Math.hypot(dx, dy);
  player.moving = Boolean(length);
  if (!length) return;
  player.dx = dx / length;
  player.dy = dy / length;
  player.x = Math.max(18, Math.min(678, player.x + player.dx * step));
  player.y = Math.max(124, Math.min(545, player.y + player.dy * step));
}

export function nearestPlot(state) {
  const { x, y, dx, dy } = state.player;
  let best = null;
  let bestRank = Infinity;
  for (const plot of state.plots) {
    const px = plot.x - x;
    const py = plot.y - y;
    const distance = Math.hypot(px, py);
    if (distance > 83) continue;
    const rank = distance - (px * dx + py * dy) * 0.32;
    if (rank < bestRank) {
      best = plot;
      bestRank = rank;
    }
  }
  return best;
}
