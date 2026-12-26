// Keyboard and mouse: held movement and attack, plus short-lived presses so an early key still counts.
'use strict';

const KEY_ACTIONS = {
  Space: 'dash', KeyQ: 'nova', KeyR: 'spectrum', Digit1: 'drinkHp', Digit2: 'drinkMp', KeyE: 'use', KeyF: 'use',
  KeyH: 'compact', KeyI: 'inventory', Tab: 'inventory', KeyM: 'map', Escape: 'pause', KeyP: 'pause',
};
const PRESS_LIFE = 0.22;

class Input {
  constructor(surface) {
    this.keys = new Set(); this.presses = {}; this.held = { attack: false }; this.mouse = { x: innerWidth * 0.5, y: innerHeight * 0.4 };
    this.moveX = 0; this.moveZ = 0; this.onAction = null;
    addEventListener('keydown', (ev) => {
      const action = KEY_ACTIONS[ev.code];
      if (action || ev.code.startsWith('Arrow')) ev.preventDefault();
      if (ev.repeat) return;
      this.keys.add(ev.code);
      if (action) this.press(action);
    });
    addEventListener('keyup', (ev) => this.keys.delete(ev.code));
    addEventListener('blur', () => { this.keys.clear(); this.held.attack = false; });
    addEventListener('mousemove', (ev) => { this.mouse.x = ev.clientX; this.mouse.y = ev.clientY; });
    surface.addEventListener('mousedown', (ev) => { ev.preventDefault(); if (ev.button === 0) this.held.attack = true; if (ev.button === 2) this.press('comet'); });
    addEventListener('mouseup', (ev) => { if (ev.button === 0) this.held.attack = false; });
    addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
  press(action) { this.presses[action] = PRESS_LIFE; if (this.onAction) this.onAction(action); }
  // True once per press, while the press is still fresh.
  taken(action) { if (!(this.presses[action] > 0)) return false; this.presses[action] = 0; return true; }
  update(dt) {
    for (const k in this.presses) this.presses[k] -= dt;
    const on = (...codes) => codes.some((c) => this.keys.has(c)) ? 1 : 0;
    this.moveX = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'); this.moveZ = on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp');
  }
}
