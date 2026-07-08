export const FIELD_W = 1280;
export const FIELD_H = 720;

export const STAR_POS = { x: 640, y: 360 };
export const CORE_RADIUS = 30;
export const HALO_RADIUS = 120;

export const SHIP_RADIUS = 14;
export const SHIP_ROTATE_SPEED = 300; // deg/s
export const SHIP_THRUST_ACCEL = 480; // px/s^2
export const SHIP_DRAG_HALF_LIFE = 3.0; // seconds to lose half speed
export const SHIP_SPEED_CAP = 680; // px/s
export const SAFE_POINT = { x: 640, y: 560 };
export const SAFE_FACING = 270; // degrees, straight up

export const GRAVITY_MU = 4_500_000;
export const GRAVITY_SOFTEN = 90;

export const BULLET_RADIUS = 3;
export const BULLET_MUZZLE_SPEED = 520; // px/s along facing, added to ship velocity
export const BULLET_LIFETIME = 1.5; // s
export const BULLET_MAX_ONSCREEN = 4;
export const BULLET_COOLDOWN = 0.18; // s

export const SPLIT_KICK_BULLET = 90; // px/s perpendicular to bullet travel
export const SPLIT_KICK_TORPEDO = 240; // px/s radially outward

export type RockSize = "large" | "medium" | "small";

export interface RockSpec {
  radius: number;
  speedMin: number;
  speedMax: number;
  score: number;
  health: number;
}

export const ROCK_SPECS: Record<RockSize, RockSpec> = {
  large: { radius: 46, speedMin: 60, speedMax: 110, score: 20, health: 3 },
  medium: { radius: 26, speedMin: 90, speedMax: 150, score: 50, health: 2 },
  small: { radius: 14, speedMin: 130, speedMax: 210, score: 100, health: 1 },
};

export const SAUCER_RADIUS = 18;
export const SAUCER_SPEED = 140; // px/s
export const SAUCER_SCORE = 200;
export const SAUCER_FIRST_SPAWN = 18; // s
export const SAUCER_RESPAWN_MIN = 25; // s
export const SAUCER_RESPAWN_MAX = 35; // s
export const SAUCER_WEAVE_PERIOD = 1.0; // s
export const SAUCER_MAX_DISTANCE = FIELD_W * 1.5;
export const SAUCER_MAX_LIFETIME = 12; // s
export const SAUCER_FIRE_PERIOD = 1.6; // s
export const SAUCER_AIM_ERROR_DEG = 10;
export const SAUCER_BULLET_SPEED = 300; // px/s
export const SAUCER_BULLET_LIFETIME = 1.4; // s
export const SAUCER_AVOID_RADIUS = CORE_RADIUS + SAUCER_RADIUS + 20;

export const TORPEDO_KEY = "KeyF";
export const TORPEDO_SPEED = 420; // px/s
export const TORPEDO_RADIUS = 6;
export const TORPEDO_CONE_DEG = 15; // half-angle
export const TORPEDO_TURN_RATE = 160; // deg/s
export const TORPEDO_LIFETIME = 3.5; // s
export const TORPEDO_RECHARGE = 10; // s

export const LIVES_START = 3;
export const EXTRA_LIFE_THRESHOLD = 10_000;
export const RESPAWN_INVULN = 2.5; // s
export const DEATH_PAUSE = 1.1; // s of explosion before respawn / game-over

export const WAVE_BANNER_DURATION = 1.5; // s
export const WAVE_SPEED_SCALE_PER_WAVE = 0.04;
export const WAVE_SPEED_SCALE_CAP = 0.4;

export const FIXED_DT = 1 / 120;

export const PALETTE = {
  background: "#060910",
  ship: "#6cf0ff",
  thrust: "#ffd166",
  bullet: "#f2f5f7",
  rock: "#9aa7bd",
  starCore: "#ffd27a",
  starHalo: "#ff7b3d",
  saucer: "#ff5c8a",
  textPrimary: "#e6edf3",
  textSecondary: "#8a94a6",
  textFaint: "#4a5567",
  torpedo: "#b8ff5c",
};

export const FONT_STACK =
  '"SFMono-Regular", "Consolas", "Liberation Mono", "Menlo", "Courier New", monospace';
