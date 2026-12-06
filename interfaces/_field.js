/* Shared answer field — the same MathLive box the Text interface uses, with a plain-input fallback.
   Ned.field({ multiline, width, label, placeholder, value, onInput }) -> { el, get(), set(v), focus() }
   get() returns LaTeX when MathLive is loaded, plain text otherwise; the markers read both. */
(function () {
  const hasMath = () => window.customElements && customElements.get('math-field');
  /* Make a MathLive field behave like a normal text box for words: no auto-conversion of "in", "and", "lt", "ch"…
     into maths symbols, and the space bar types a space. MathLive only keeps these settings once the field is on
     the page, so they are applied now, when it mounts, and on the next frame. */
  Ned.plainTyping = function (mf) {
    const apply = () => { try { mf.inlineShortcuts = {}; } catch (e) {} try { mf.mathModeSpace = '\\;'; } catch (e) {} try { mf.menuItems = []; } catch (e) {} try { mf.smartFence = false; } catch (e) {} try { mf.letterShapeStyle = 'upright'; } catch (e) {} };   // letters upright, not maths italic
    apply(); mf.addEventListener('mount', apply);
    if (window.requestAnimationFrame) requestAnimationFrame(apply);
    setTimeout(apply, 0);
  };
  /* a textarea that grows with what is typed (no inner scroll bar), as in a word processor */
  Ned.autoGrow = function (ta) {
    const fit = () => { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; };
    ta.style.overflow = 'hidden'; ta.style.resize = 'none';
    ta.addEventListener('input', fit); setTimeout(fit, 0);
    if (window.ResizeObserver) { let w = 0; new ResizeObserver(() => { if (ta.clientWidth !== w) { w = ta.clientWidth; fit(); } }).observe(ta); }
    return fit;
  };
  /* Lists as in Apple Notes / Word, in any plain answer box:
       "- " or "* " at the start of a line becomes a bullet "• ";  "1. " starts a numbered list;
       Enter continues the list (next bullet or number); Enter on an empty item ends the list;
       Ned.listBar(ta) adds two small buttons, Bullets and Numbers, for the selected lines. */
  const ITEM = /^(\s*)(•|\d+[.)])[ \t]/;
  function put(ta, a, b, text) {
    ta.focus(); ta.setSelectionRange(a, b);
    let ok = false; try { ok = text ? document.execCommand('insertText', false, text) : document.execCommand('delete', false); } catch (e) {}
    if (!ok) { ta.setRangeText(text, a, b, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); }
    ta.setSelectionRange(a + text.length, a + text.length);
  }
  function lineAt(v, pos) { const s = v.lastIndexOf('\n', pos - 1) + 1; let e = v.indexOf('\n', pos); if (e < 0) e = v.length; return [s, e]; }
  Ned.smartLists = function (ta) {
    if (ta._lists) return; ta._lists = true;
    ta.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || ta.selectionStart !== ta.selectionEnd) return;
      const v = ta.value, pos = ta.selectionStart, [ls, le] = lineAt(v, pos), line = v.slice(ls, le), m = line.match(ITEM);
      if (!m) return;
      e.preventDefault();
      if (!line.slice(m[0].length).trim()) { put(ta, ls, le, ''); return; }                 // empty item: end the list
      const next = m[2] === '•' ? '•' : (parseInt(m[2], 10) + 1) + m[2].replace(/\d+/, '');
      put(ta, pos, pos, '\n' + m[1] + next + ' ');
    });
    ta.addEventListener('input', (e) => {
      if (e.inputType && e.inputType !== 'insertText') return;
      const v = ta.value, pos = ta.selectionStart, [ls] = lineAt(v, pos), head = v.slice(ls, pos);
      if (/^\s*[-*] $/.test(head)) put(ta, pos - 2, pos, '• ');
    });
  };
  Ned.listBar = function (ta) {
    const bar = Ned.el('div', { class: 'ned-listbar', role: 'toolbar', 'aria-label': 'Lists' });
    const mk = (label, title, kind) => {
      const b = Ned.el('button', { type: 'button', class: 'ned-lb', title }, [label]);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => {
        const v = ta.value, a = lineAt(v, ta.selectionStart)[0], z = lineAt(v, ta.selectionEnd)[1];
        const lines = v.slice(a, z).split('\n'), all = lines.every(l => !l.trim() || (kind === '•' ? /^\s*•\s/.test(l) : /^\s*\d+[.)]\s/.test(l)));
        let n = 0;
        const out = lines.map(l => { const bare = l.replace(ITEM, '$1'); if (all) return bare; if (!l.trim() && lines.length > 1) return l; n++; return bare.replace(/^(\s*)/, '$1' + (kind === '•' ? '• ' : n + '. ')); }).join('\n');
        put(ta, a, z, out);
      });
      return b;
    };
    bar.appendChild(mk('• Bullets', 'Bulleted list (or type "- ")', '•'));
    bar.appendChild(mk('1. Numbers', 'Numbered list (or type "1. ")', '1'));
    return bar;
  };
  /* an answer saved by an older maths box, shown as plain text */
  Ned.plainText = function (s) {
    s = String(s == null ? '' : s);
    if (!/\\/.test(s)) return s;
    return s.replace(/\\text\{([^{}]*)\}/g, '$1').replace(/\\displaylines/g, '').replace(/\\\\/g, '\n').replace(/\\placeholder\{\}/g, '')
      .replace(/\\[,;: ]/g, ' ').replace(/[{}]/g, '').trim();
  };
  /* Enter starts a new line in an answer box, as in a word processor (a MathLive box marked data-lines).
     MathLive itself ignores Enter, so it is caught here first and turned into a new row. */
  if (!Ned._linesKey) {
    Ned._linesKey = true;
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing || e.ctrlKey || e.metaKey) return;
      const mf = e.target && e.target.closest && e.target.closest('math-field[data-lines]');
      if (!mf || mf.readOnly || mf.hasAttribute('read-only')) return;
      e.preventDefault(); e.stopPropagation();
      try { mf.executeCommand('addRowAfter'); } catch (x) {}
      try { mf.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) {}
    }, true);
  }
  Ned.field = function (o) {
    o = o || {};
    let el;
    if (hasMath() && !o.plain && !o.multiline) {          // a box of several lines is a plain text box (Word-like)
      el = document.createElement('math-field');
      el.style.cssText = 'display:block;width:' + (o.width || '100%') + ';max-width:100%;font-size:' + (o.fontSize || '1.15rem') + ';padding:7px 9px;' +
        'min-height:' + (o.multiline ? '4.2rem' : '2.4rem') + ';border:1px solid var(--line);border-radius:6px;background:#fffdf7;';
      el.mathVirtualKeyboardPolicy = 'manual';
      if (o.multiline) el.setAttribute('data-lines', '');
      Ned.plainTyping(el);
    } else {
      el = document.createElement(o.multiline ? 'textarea' : 'input');
      if (!o.multiline) el.type = 'text'; else { el.rows = 3; Ned.autoGrow(el); Ned.smartLists(el); }
      el.className = 'ned-input';
      el.style.cssText = 'display:block;width:' + (o.width || '100%') + ';max-width:100%;' + (o.multiline ? 'resize:vertical;' : '');
      if (o.placeholder) el.placeholder = o.placeholder;
    }
    if (o.label) el.setAttribute('aria-label', o.label);
    if (o.value) el.value = el.tagName === 'MATH-FIELD' ? o.value : Ned.plainText(o.value);
    if (o.onInput) el.addEventListener('input', () => o.onInput(el.value));
    return { el, get: () => (el.value || '').trim(), set: (v) => { el.value = v || ''; }, focus: () => el.focus() };
  };
  /* a small caption above a control */
  Ned.labelled = function (text, node) {
    return Ned.el('label', { style: 'display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--muted);' }, [Ned.el('span', {}, [text]), node]);
  };
})();
