import Phaser from 'phaser';

export type Effect =
  | { readonly kind: 'pop'; readonly x: number; readonly y: number }
  | { readonly kind: 'celebrate' }
  | { readonly kind: 'rain' };

export interface EffectsGame {
  readonly play: (effect: Effect) => void;
  readonly destroy: () => void;
}

/** Rose, ciel, soleil, menthe et blanc : les couleurs du jeu (styles/index.css). */
const COLORS = [0xff7391, 0x55bdff, 0xffcb3d, 0x3dd9a2, 0xffffff];

class EffectsScene extends Phaser.Scene {
  private readonly onReady: () => void;

  constructor(onReady: () => void) {
    super('effects');
    this.onReady = onReady;
  }

  create() {
    const drawing = this.make.graphics({}, false);
    drawing.fillStyle(0xffffff).fillCircle(12, 12, 12).generateTexture('bubble', 24, 24);
    drawing.clear().lineStyle(5, 0xffffff).strokeCircle(12, 12, 9).generateTexture('ring', 24, 24);
    drawing.clear().fillStyle(0xffffff).fillRect(0, 0, 10, 18).generateTexture('paper', 10, 18);
    drawing.destroy();
    this.onReady();
  }

  /** Appelée à chaque image : quand il ne reste rien à dessiner, la boucle s'endort. */
  override update() {
    if (this.children.length === 0) {
      // Après ce rendu, qui efface les dernières particules.
      this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
        if (this.children.length === 0) {
          this.game.loop.sleep();
        }
      });
    }
  }

  play(effect: Effect) {
    const { width, height } = this.scale;
    switch (effect.kind) {
      case 'pop':
        this.burst('bubble', 10, effect.x, effect.y, 260, 700);
        this.burst('ring', 6, effect.x, effect.y, 180, 700);
        break;
      case 'celebrate':
        for (const x of [width * 0.15, width * 0.85]) {
          this.burst('paper', 36, x, height * 0.75, 720, 2200);
          this.burst('bubble', 16, x, height * 0.75, 560, 2000);
        }
        break;
      case 'rain':
        this.rain('paper', width, height, 14);
        this.rain('bubble', width, height, 30);
        this.rain('ring', width, height, 55);
        break;
    }
  }

  /** Éclat d'un seul coup, dirigé vers le haut puis repris par la gravité. */
  private burst(
    texture: string,
    count: number,
    x: number,
    y: number,
    speed: number,
    lifespan: number,
  ) {
    const emitter = this.add.particles(0, 0, texture, {
      emitting: false,
      speed: { min: speed * 0.4, max: speed },
      angle: { min: 200, max: 340 },
      gravityY: speed * 1.6,
      lifespan: { min: lifespan * 0.6, max: lifespan },
      rotate: { start: 0, end: 540 },
      scale: { start: 1, end: 0.2 },
      alpha: { start: 1, end: 0 },
      tint: COLORS,
    });
    emitter.explode(count, x, y);
    this.time.delayedCall(lifespan, () => {
      emitter.destroy();
    });
  }

  /** Pluie de deux secondes sur toute la largeur. */
  private rain(texture: string, width: number, height: number, frequency: number) {
    const lifespan = 2500;
    const emitter = this.add.particles(0, -20, texture, {
      x: { min: 0, max: width },
      speedX: { min: -60, max: 60 },
      speedY: { min: height / 5, max: height / 2.5 },
      gravityY: height / 6,
      lifespan,
      frequency,
      rotate: { start: 0, end: 720 },
      scale: { min: 0.5, max: 1.1 },
      alpha: { start: 1, end: 0 },
      tint: COLORS,
    });
    this.time.delayedCall(2000, () => {
      emitter.stop();
    });
    this.time.delayedCall(2000 + lifespan, () => {
      emitter.destroy();
    });
  }
}

/**
 * Calque d'effets : il ne connaît ni les questions ni le score (ADR-0006). La boucle de rendu dort
 * entre deux effets pour ne pas user la batterie.
 */
export function createEffectsGame(parent: HTMLElement): Promise<EffectsGame> {
  return new Promise((resolve) => {
    const scene = new EffectsScene(() => {
      resolve({
        play: (effect) => {
          scene.play(effect);
          // Après l'ajout des particules : le réveil calcule aussitôt une image.
          game.loop.wake();
        },
        destroy: () => {
          // La destruction a lieu à l'image suivante : la boucle doit tourner.
          game.loop.wake();
          game.destroy(true);
        },
      });
    });
    const game = new Phaser.Game({
      parent,
      transparent: true,
      banner: false,
      autoFocus: false,
      audio: { noAudio: true },
      input: { mouse: false, touch: false, keyboard: false, gamepad: false },
      scale: { mode: Phaser.Scale.RESIZE },
      scene,
    });
  });
}
