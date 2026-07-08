import * as Audio from "./audio";
import { DEATH_PAUSE, FIELD_H, FIELD_W } from "./constants";
import { Keys } from "./input";
import { GameEvent, stepWorld } from "./physics";
import { drawField, drawHUD } from "./render";
import { drawGameOverScreen, drawHowToPlayScreen, drawPausedOverlay, drawTitleScreen } from "./screens";
import { newWorld, World } from "./world";

export type StateName = "title" | "how-to-play" | "playing" | "paused" | "game-over";

export class Game {
  state: StateName = "title";
  world: World = newWorld();
  titleSelection = 0;
  pauseSelection = 0;
  gameOverSelection = 0;
  gameOverAt = 0;

  update(dt: number): void {
    switch (this.state) {
      case "title":
        this.updateTitle();
        break;
      case "how-to-play":
        this.updateHowToPlay();
        break;
      case "playing":
        this.updatePlaying(dt);
        break;
      case "paused":
        this.updatePaused();
        break;
      case "game-over":
        this.updateGameOver();
        break;
    }
  }

  private updateTitle(): void {
    if (Keys.menuUp() || Keys.menuDown()) {
      this.titleSelection = 1 - this.titleSelection;
      Audio.playMenuMove();
    }
    if (Keys.menuConfirm()) {
      Audio.playMenuConfirm();
      if (this.titleSelection === 0) {
        this.world = newWorld();
        this.state = "playing";
      } else {
        this.state = "how-to-play";
      }
    }
  }

  private updateHowToPlay(): void {
    if (Keys.menuBack() || Keys.menuConfirm()) {
      Audio.playMenuConfirm();
      this.state = "title";
    }
  }

  private updatePlaying(dt: number): void {
    if (Keys.pause()) {
      Audio.playMenuConfirm();
      this.pauseSelection = 0;
      this.state = "paused";
      Audio.setThrusting(false);
      return;
    }
    const events = stepWorld(this.world, dt);
    this.handleEvents(events);
    Audio.setThrusting(this.world.ship.alive && this.world.ship.thrusting);
    Audio.setSaucerPresence(this.world.saucer !== null);

    if (this.world.gameOver && this.world.deathAt !== null) {
      if (this.world.simTime - this.world.deathAt >= DEATH_PAUSE) {
        this.gameOverSelection = 0;
        this.state = "game-over";
        Audio.setThrusting(false);
        Audio.setSaucerPresence(false);
      }
    }
  }

  private updatePaused(): void {
    if (Keys.menuBack()) {
      this.state = "playing";
      return;
    }
    const up = Keys.menuUp();
    const down = Keys.menuDown();
    if (up || down) {
      this.pauseSelection = (this.pauseSelection + (up ? 2 : 1)) % 3;
      Audio.playMenuMove();
    }
    if (Keys.menuConfirm()) {
      Audio.playMenuConfirm();
      if (this.pauseSelection === 0) {
        this.state = "playing";
      } else if (this.pauseSelection === 1) {
        this.world = newWorld();
        this.state = "playing";
      } else {
        this.state = "title";
      }
    }
  }

  private updateGameOver(): void {
    if (Keys.menuUp() || Keys.menuDown()) {
      this.gameOverSelection = 1 - this.gameOverSelection;
      Audio.playMenuMove();
    }
    if (Keys.menuConfirm()) {
      Audio.playMenuConfirm();
      if (this.gameOverSelection === 0) {
        this.world = newWorld();
        this.state = "playing";
      } else {
        this.state = "title";
      }
    }
  }

  private handleEvents(events: GameEvent[]): void {
    for (const e of events) {
      switch (e) {
        case "fire":
          Audio.playFire();
          break;
        case "torpedoFire":
          Audio.playTorpedo();
          break;
        case "shatter":
          Audio.playShatter();
          break;
        case "hit":
          Audio.playHit();
          break;
        case "saucerKill":
          Audio.playSaucerKill();
          break;
        case "shipDeath":
          Audio.playShipDeath();
          break;
        case "extraLife":
          Audio.playExtraLife();
          break;
        case "waveStart":
          Audio.playWaveStart();
          break;
        default:
          break;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, FIELD_W, FIELD_H);
    switch (this.state) {
      case "title":
        drawTitleScreen(ctx, this.titleSelection);
        break;
      case "how-to-play":
        drawHowToPlayScreen(ctx);
        break;
      case "playing":
        drawField(ctx, this.world);
        drawHUD(ctx, this.world, true);
        break;
      case "paused":
        drawField(ctx, this.world);
        drawHUD(ctx, this.world, true);
        drawPausedOverlay(ctx, this.pauseSelection);
        break;
      case "game-over":
        drawGameOverScreen(ctx, this.world.score, this.world.wave, this.gameOverSelection);
        break;
    }
  }
}
