// gardener.js — the player character: position, motion, targeting.
// Movement is either free (held keys, 190 px/s, clamped to the garden)
// or a walk toward a clicked plot whose arrival callback fires the
// pending tend. nearestPlot picks what a Space/E press acts on: the
// closest plot within reach, scored with a bonus for lying in the
// direction the gardener currently faces.
export function makeGardener() {
  return { x: 331, y: 326, dx: 0, dy: -1, target: null, moving: false };
}

export function moveGardener(player, keys, delta) {
  let dx = Number(keys.has('d') || keys.has('arrowright'))
    - Number(keys.has('a') || keys.has('arrowleft'));
  let dy = Number(keys.has('s') || keys.has('arrowdown'))
    - Number(keys.has('w') || keys.has('arrowup'));
  if (dx || dy) player.target = null;
  const step = 190 * delta;

  if (player.target) {
    dx = player.target.x - player.x;
    dy = player.target.y - player.y;
    if (Math.hypot(dx, dy) <= step) {
      const destination = player.target;
      player.x = destination.x;
      player.y = destination.y;
      player.target = null;
      player.moving = false;
      destination.arrive();
      return;
    }
  }

  const length = Math.hypot(dx, dy);
  player.moving = length > 0;
  if (!length) return;
  player.dx = dx / length;
  player.dy = dy / length;
  player.x = Math.max(18, Math.min(678, player.x + player.dx * step));
  player.y = Math.max(124, Math.min(545, player.y + player.dy * step));
}

export function nearestPlot(state) {
  const { x, y, dx, dy } = state.player;
  let best = null;
  let bestScore = Infinity;
  for (const plot of state.plots) {
    const offsetX = plot.x - x;
    const offsetY = plot.y - y;
    const distance = Math.hypot(offsetX, offsetY);
    if (distance > 83) continue;
    const score = distance - (offsetX * dx + offsetY * dy) * 0.32;
    if (score < bestScore) {
      best = plot;
      bestScore = score;
    }
  }
  return best;
}
