const DOWN = new Set<string>();
const PRESSED = new Set<string>();

const TRACKED = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyA",
  "KeyD",
  "KeyW",
  "KeyS",
  "Space",
  "KeyF",
  "Enter",
  "Escape",
  "KeyP",
  "KeyM",
]);

export function initInput(): void {
  window.addEventListener("keydown", (e) => {
    if (!TRACKED.has(e.code)) return;
    if (!DOWN.has(e.code)) PRESSED.add(e.code);
    DOWN.add(e.code);
    e.preventDefault();
  });
  window.addEventListener("keyup", (e) => {
    if (!TRACKED.has(e.code)) return;
    DOWN.delete(e.code);
    e.preventDefault();
  });
  window.addEventListener("blur", () => {
    DOWN.clear();
  });
}

export function isDown(code: string): boolean {
  return DOWN.has(code);
}

/** True on the tick the key transitioned from up to down; consumes the edge. */
export function wasPressed(code: string): boolean {
  if (PRESSED.has(code)) {
    PRESSED.delete(code);
    return true;
  }
  return false;
}

export function clearFrameEdges(): void {
  PRESSED.clear();
}

export const Keys = {
  left: () => isDown("ArrowLeft") || isDown("KeyA"),
  right: () => isDown("ArrowRight") || isDown("KeyD"),
  thrust: () => isDown("ArrowUp") || isDown("KeyW"),
  fire: () => isDown("Space"),
  torpedo: () => isDown("KeyF"),
  menuUp: () => wasPressed("ArrowUp") || wasPressed("KeyW"),
  menuDown: () => wasPressed("ArrowDown") || wasPressed("KeyS"),
  menuConfirm: () => wasPressed("Enter") || wasPressed("Space"),
  menuBack: () => wasPressed("Escape"),
  pause: () => wasPressed("Escape") || wasPressed("KeyP"),
  torpedoPressed: () => wasPressed("KeyF"),
  firePressed: () => wasPressed("Space"),
};
