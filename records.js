'use strict';

const Records = (() => {
  const STORAGE_KEY = 'tetris-records';
  const MAX_ENTRIES = 5;
  const MAX_NAME_LENGTH = 12;
  const DEFAULT_NAME = 'Anónimo';

  let combo = 0;
  let bestComboThisGame = 0;
  let pendingEntry = null;
  let highlightedIndex = -1;
  let confirmingReset = false;
  let activeContainer = null;

  const isCount = v => Number.isFinite(v) && v >= 0;

  function emptyState() {
    return { records: [], mejorCombo: 0, lineasMax: 0 };
  }

  function sanitizeEntry(e) {
    if (!e || typeof e !== 'object') return null;
    if (typeof e.nombre !== 'string' || !isCount(e.puntos) || !isCount(e.lineas)) return null;
    return {
      nombre: e.nombre.slice(0, MAX_NAME_LENGTH),
      puntos: e.puntos,
      lineas: e.lineas,
      fecha: typeof e.fecha === 'string' ? e.fecha : '',
    };
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!data || typeof data !== 'object' || Array.isArray(data)) return emptyState();
      const list = Array.isArray(data.records) ? data.records : [];
      return {
        records: list.map(sanitizeEntry).filter(Boolean)
          .sort((a, b) => b.puntos - a.puntos).slice(0, MAX_ENTRIES),
        mejorCombo: isCount(data.mejorCombo) ? data.mejorCombo : 0,
        lineasMax: isCount(data.lineasMax) ? data.lineasMax : 0,
      };
    } catch {
      return emptyState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Sin almacenamiento (modo privado o cuota llena): el juego sigue sin records.
    }
  }

  function qualifies(state, points) {
    if (points <= 0) return false;
    return state.records.length < MAX_ENTRIES || points > state.records[state.records.length - 1].puntos;
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function buildTable(state) {
    const table = el('table', undefined, 'records-table');
    const head = table.createTHead().insertRow();
    ['#', 'Nombre', 'Puntos', 'Líneas'].forEach(t => head.appendChild(el('th', t)));
    const body = table.createTBody();
    if (!state.records.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = 4;
      cell.className = 'records-empty';
      cell.textContent = 'Sin records todavía';
      return table;
    }
    state.records.forEach((r, i) => {
      const row = body.insertRow();
      if (i === highlightedIndex) row.className = 'records-highlight';
      [i + 1, r.nombre, r.puntos.toLocaleString(), r.lineas].forEach(v => {
        row.insertCell().textContent = v;
      });
    });
    return table;
  }

  function buildNameForm(state) {
    const form = el('form', undefined, 'records-name-form');
    form.appendChild(el('label', '¡Entraste al top 5! Tu nombre:', 'records-name-label'));
    const input = el('input');
    input.type = 'text';
    input.maxLength = MAX_NAME_LENGTH;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Tu nombre para la tabla de records');
    form.appendChild(input);
    form.appendChild(el('button', 'Guardar', 'records-btn'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = input.value.trim().slice(0, MAX_NAME_LENGTH) || DEFAULT_NAME;
      const current = load();
      current.records.push({ nombre: name, puntos: pendingEntry.puntos, lineas: pendingEntry.lineas, fecha: new Date().toISOString().slice(0, 10) });
      current.records.sort((a, b) => b.puntos - a.puntos);
      // Con empate, la partida nueva queda por detrás de las anteriores.
      highlightedIndex = current.records.map(r => r.nombre === name && r.puntos === pendingEntry.puntos && r.lineas === pendingEntry.lineas).lastIndexOf(true);
      current.records = current.records.slice(0, MAX_ENTRIES);
      save(current);
      pendingEntry = null;
      render(activeContainer);
    });
    setTimeout(() => input.focus(), 0);
    return form;
  }

  function buildResetControl() {
    const box = el('div', undefined, 'records-reset');
    if (!confirmingReset) {
      const btn = el('button', 'Resetear records', 'records-btn records-btn-secondary');
      btn.type = 'button';
      btn.addEventListener('click', () => { confirmingReset = true; render(activeContainer); });
      box.appendChild(btn);
      return box;
    }
    box.appendChild(el('span', '¿Borrar todos los records?', 'records-confirm-text'));
    const yes = el('button', 'Sí, borrar', 'records-btn records-btn-danger');
    yes.type = 'button';
    yes.addEventListener('click', () => {
      save(emptyState());
      confirmingReset = false;
      highlightedIndex = -1;
      render(activeContainer);
    });
    const no = el('button', 'Cancelar', 'records-btn records-btn-secondary');
    no.type = 'button';
    no.addEventListener('click', () => { confirmingReset = false; render(activeContainer); });
    box.append(yes, no);
    return box;
  }

  function render(container) {
    activeContainer = container;
    const state = load();
    container.replaceChildren();
    if (pendingEntry) container.appendChild(buildNameForm(state));
    container.appendChild(buildTable(state));
    const stats = el('div', undefined, 'records-stats');
    stats.appendChild(el('span', `Mejor combo: ${state.mejorCombo}`));
    stats.appendChild(el('span', `Líneas máximas: ${state.lineasMax}`));
    container.appendChild(stats);
    container.appendChild(buildResetControl());
  }

  return {
    startGame() {
      combo = 0;
      bestComboThisGame = 0;
      pendingEntry = null;
      highlightedIndex = -1;
      confirmingReset = false;
    },
    registerLock(clearedLines) {
      combo = clearedLines > 0 ? combo + 1 : 0;
      bestComboThisGame = Math.max(bestComboThisGame, combo);
    },
    finishGame(points, linesCleared, container) {
      const state = load();
      state.mejorCombo = Math.max(state.mejorCombo, bestComboThisGame);
      state.lineasMax = Math.max(state.lineasMax, linesCleared);
      pendingEntry = qualifies(state, points) ? { puntos: points, lineas: linesCleared } : null;
      highlightedIndex = -1;
      confirmingReset = false;
      save(state);
      render(container);
    },
    showStart(container) {
      confirmingReset = false;
      highlightedIndex = -1;
      pendingEntry = null;
      render(container);
    },
  };
})();

const startScreen = document.getElementById('start-screen');
Records.showStart(document.getElementById('start-records'));
document.getElementById('play-btn').addEventListener('click', () => {
  startScreen.classList.add('hidden');
  init();
});
