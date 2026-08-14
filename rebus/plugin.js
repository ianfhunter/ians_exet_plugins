/**
 * Rebus cells plugin for Exet.
 *
 * When enabled, all puzzles support multi-letter grid cells via Exolve's
 * rebus-cells option.
 *
 * Bundled in Exet via the ians_exet_plugins git submodule at
 * plugins/ians_exet_plugins/.
 */

const EXET_REBUS_EXTRA_ALLOW_CHARS = '/';

function exetRebusMergeAllowChars(existing, toAdd) {
  const chars = new Set(existing.split(''));
  for (const c of toAdd) {
    if (c) {
      chars.add(c);
    }
  }
  return Array.from(chars).join('');
}

function exetRebusProcessExolveOptions(opts, state) {
  const out = [];
  for (const opt of opts) {
    if (opt == 'rebus-cells') {
      continue;
    }
    if (opt.startsWith('allow-chars:')) {
      state.allowCharsHandled = true;
      let chars = opt.substring('allow-chars:'.length);
      chars = exetRebusMergeAllowChars(chars, EXET_REBUS_EXTRA_ALLOW_CHARS);
      if (chars.length > 0) {
        out.push('allow-chars:' + chars);
      }
      continue;
    }
    out.push(opt);
  }
  if (!state.rebusHandled) {
    out.unshift('rebus-cells');
    state.rebusHandled = true;
  }
  if (!state.allowCharsHandled) {
    out.push('allow-chars:' + EXET_REBUS_EXTRA_ALLOW_CHARS);
    state.allowCharsHandled = true;
  }
  return out;
}

function exetRebusEnsureAllowChars(puz) {
  if (!puz || !puz.hasRebusCells) {
    return;
  }
  if (!puz.allowChars) {
    puz.allowChars = {};
  }
  for (const c of EXET_REBUS_EXTRA_ALLOW_CHARS) {
    puz.allowChars[c] = true;
  }
}

function exetRebusSyncOptionInOtherSec(exet) {
  const lines = [];
  const state = {rebusHandled: false, allowCharsHandled: false};
  for (const line of exet.exolveOtherSec.split('\n')) {
    const t = line.trim();
    if (!t.startsWith('exolve-option:')) {
      if (t) {
        lines.push(line);
      }
      continue;
    }
    let opts = t.substring('exolve-option:'.length).trim().split(/\s+/);
    opts = exetRebusProcessExolveOptions(opts, state);
    if (opts.length > 0) {
      lines.push('  exolve-option: ' + opts.join(' '));
    }
  }
  if (!state.rebusHandled) {
    const opts = exetRebusProcessExolveOptions([], state);
    lines.unshift('  exolve-option: ' + opts.join(' '));
  } else if (!state.allowCharsHandled) {
    lines.push('  exolve-option: allow-chars:' + EXET_REBUS_EXTRA_ALLOW_CHARS);
  }
  exet.exolveOtherSec = lines.join('\n').trim();
}

function exetRebusApplyToPuzzle(exet, puz) {
  if (puz.langMaxCharCodes > 1 || puz.hasDgmlessCells) {
    return;
  }
  if (!puz.hasRebusCells) {
    puz.hasRebusCells = true;
    puz.multiLetter = true;
    if (puz.adjustRebusFonts) {
      puz.adjustRebusFonts();
    }
  }
  exetRebusSyncOptionInOtherSec(exet);
  exetRebusEnsureAllowChars(puz);
}

function exetRebusLightHasContent(exet, ci) {
  if (!exet.puz || !exet.puz.hasRebusCells || !ci) {
    return false;
  }
  const cells = exet.puz.getAllCells(ci);
  for (const cell of cells) {
    const gridCell = exet.puz.grid[cell[0]][cell[1]];
    const letter = gridCell.currLetter;
    if (letter != '?' && letter != '0' && letter.length > 1) {
      return true;
    }
  }
  return false;
}

function exetRebusShouldStayInCellForArrow(exet, key) {
  if (!exet.puz || !exet.puz.hasRebusCells) {
    return false;
  }
  if (key != 37 && key != 39) {
    return false;
  }
  const gridCell = exet.puz.currCell();
  if (!gridCell || !gridCell.isLight || gridCell.noRebus || gridCell.prefill) {
    return false;
  }
  const inp = exet.puz.gridInput;
  const text = inp.value;
  if (text.length <= 1) {
    return false;
  }
  const start = inp.selectionStart;
  const end = inp.selectionEnd;
  if (start == null || end == null) {
    return false;
  }
  if (key == 37) {
    return start > 0;
  }
  return end < text.length;
}

function exetRebusMoveCellCaret(exet, key) {
  const inp = exet.puz.gridInput;
  const start = inp.selectionStart;
  const end = inp.selectionEnd;
  if (start == null || end == null || start != end) {
    return false;
  }
  if (key == 37 && start > 0) {
    inp.setSelectionRange(start - 1, start - 1);
    return true;
  }
  if (key == 39 && start < inp.value.length) {
    inp.setSelectionRange(start + 1, start + 1);
    return true;
  }
  return false;
}

function exetRebusHandleGridKeyDown(exet, e) {
  if (!exet.puz || !exet.puz.hasRebusCells) {
    return;
  }
  const gridCell = exet.puz.currCell();
  if (!gridCell || !gridCell.isLight || gridCell.noRebus || gridCell.prefill) {
    return;
  }
  const key = e.keyCode || e.which;
  const inp = exet.puz.gridInput;

  if ((key == 37 || key == 39) && inp.value.length > 1 &&
      exetRebusMoveCellCaret(exet, key)) {
    e.preventDefault();
    exet.rebusIntraCellNavDone = true;
    exet.puz.enableMultiLetterEntry();
    return;
  }

  if (e.code !== 'Slash' && e.key !== '/') {
    return;
  }
  exetRebusEnsureAllowChars(exet.puz);
  e.preventDefault();
  e.stopImmediatePropagation();
  exet.puz.lastKeyHadShift = true;
  exet.puz.enableMultiLetterEntry();
  const curr = (gridCell.currLetter != '0' && gridCell.currLetter != '?') ?
      exet.puz.stateToDisplayChar(gridCell.currLetter) : '';
  exet.puz.gridInput.value = curr + '/';
  exet.puz.handleGridInput();
  exet.handleGridInput();
}

exetPlugins.register({
  id: 'rebus',

  setup(api) {
    api.on('exet:init', (ctx) => {
      ctx.exet.rebusIntraCellNavDone = false;
    });

    api.addFilter('gridCell.solution.valid', (ctx) => {
      if (!ctx.puz.hasRebusCells) {
        return;
      }
      if (ctx.solution == '?' || ctx.solution == '0') {
        ctx.valid = true;
        return;
      }
      ctx.valid = ctx.puz.isValidStateChar(ctx.solution);
    });

    api.on('puzzle:set', (ctx) => {
      exetRebusApplyToPuzzle(ctx.exet, ctx.puz);
    });

    api.on('arrowNav:before', (ctx) => {
      if (ctx.exet.rebusIntraCellNavDone) {
        ctx.exet.rebusIntraCellNavDone = false;
        ctx.nav = 'skip-default';
        return;
      }
      if (exetRebusShouldStayInCellForArrow(ctx.exet, ctx.key)) {
        ctx.exet.puz.enableMultiLetterEntry();
        ctx.nav = 'skip-default';
      }
    });

    api.on('grid:spec:before', (ctx) => {
      if (ctx.puz.hasRebusCells) {
        ctx.variableWidth = true;
      }
    });

    api.addFilter('gridFill.skipLight', (ctx) => {
      if (exetRebusLightHasContent(ctx.exet, ctx.ci)) {
        ctx.skip = true;
      }
    });

    api.addFilter('gridFill.disabledMessage', (ctx) => {
      if (exetRebusLightHasContent(ctx.exet, ctx.ci)) {
        ctx.message = 'Grid-fill disabled for this entry (contains a rebus cell)';
      }
    });

    api.onInput('grid', 'keydown', exetRebusHandleGridKeyDown, {capture: true});
  },
});
