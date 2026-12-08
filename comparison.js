export function takeoffs(frames) {
  return frames.flatMap((f, i) => i && frames[i - 1].ground && !f.ground && f.y > frames[i - 1].y ? [i] : []);
}

export function quarterTurn(a, b) {
  function direction(frames) {
    const start = frames[0];
    const sample = frames.find(f => Math.hypot(f.x - start.x, f.z - start.z) >= 2);
    return sample ? Math.round(Math.atan2(sample.x - start.x, sample.z - start.z) / (Math.PI / 2)) : 0;
  }
  return (direction(a) - direction(b)) * Math.PI / 2;
}

export function compareRows(a, b, tick) {
  const values = replay => {
    const index = Math.min(tick, replay.frames.length - 1);
    const frame = replay.frames[index], previous = replay.frames[Math.max(0, index - 1)];
    const sample = replay.frames[Math.min(index + Number(replay.legacyPhase), replay.frames.length - 1)];
    const axes = ['x', 'y', 'z'];
    const velocity = sample.velocity ?? axes.map(axis => frame[axis] - previous[axis]);
    const inputs = ((sample.inputs?.[0] ?? 0) | (sample.inputs?.[1] ?? 0));
    return [
      index,
      ...(axes.map(axis => frame[axis].toFixed(3))),
      frame.yaw.toFixed(2) + '° / ' + frame.pitch.toFixed(2) + '°',
      Math.hypot(velocity[0], velocity[2]).toFixed(3) + (sample.velocity ? '' : ' (estimée)'),
      frame.ground ? 'Au sol' : 'En l’air',
      frame.sneak ? 'Oui' : 'Non',
      sample.inputs ? ['↑', '↓', '←', '→', 'Saut', 'Accroupi', 'Sprint', 'Clic G', 'Clic D', 'Clic milieu']
        .filter((_, bit) => inputs & (1 << bit)).join(' ') || 'Aucune' : 'Non enregistré'
    ];
  };
  const valuesA = values(a), valuesB = values(b);
  return ['Tick', 'X', 'Y', 'Z', 'Rotation / inclinaison', 'Vitesse horizontale (bloc/tick)',
    'État', 'Accroupi', 'Entrées'].map((label, index) => [label, valuesA[index], valuesB[index]]);

}
