// Starts the game, or says plainly why it cannot.
'use strict';

addEventListener('load', () => {
  try {
    const game = window.game = new Game(document.getElementById('dungeon-view'), document.getElementById('label-layer'));
    game.menus.showTitle();
    game.start();
  } catch (err) {
    document.body.innerHTML = `<section class="sheet"><div class="stack"><h1>Shatterlume cannot start</h1><p>${err.message}</p></div></section>`;
    throw err;
  }
});
