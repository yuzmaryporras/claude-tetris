'use strict';

const MAX_START_LEVEL = 15;

const PauseMenu = (() => {
  const menu = document.getElementById('pause-menu');
  const controlsPanel = document.getElementById('pause-controls');
  const controlsBtn = document.getElementById('pause-controls-btn');
  const levelSelect = document.getElementById('start-level');

  for (let n = 1; n <= MAX_START_LEVEL; n++) {
    const option = document.createElement('option');
    option.value = n;
    option.textContent = n;
    levelSelect.appendChild(option);
  }

  function show() {
    controlsPanel.classList.add('hidden');
    controlsBtn.setAttribute('aria-expanded', 'false');
    menu.classList.remove('hidden');
    document.getElementById('pause-resume-btn').focus();
  }

  function hide() {
    menu.classList.add('hidden');
    // Un botón enfocado seguiría reaccionando a Space/Enter al volver al juego.
    if (menu.contains(document.activeElement)) document.activeElement.blur();
  }

  controlsBtn.addEventListener('click', () => {
    const open = controlsPanel.classList.toggle('hidden') === false;
    controlsBtn.setAttribute('aria-expanded', String(open));
  });
  document.getElementById('pause-resume-btn').addEventListener('click', () => togglePause());
  document.getElementById('pause-restart-btn').addEventListener('click', () => init());

  return {
    show,
    hide,
    getStartLevel: () => Number(levelSelect.value),
  };
})();
