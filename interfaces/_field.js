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
      if (!o.multiline) el.type = 'text'; else { el.rows = 3; Ned.autoGrow(el); }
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
