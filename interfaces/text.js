/* Text box — a plain box that grows as you type, like a word processor (Enter = new line).
   Use the floating math widget for x², H₂, √, →, etc. (typed as text). Saves { latex: text } or null.
   config.multiline : taller field   config.size : "short" | "medium" | "long"
   Marked by NedMark 'text': keyword match against the mark scheme's points (with their alternatives). */

(function () {
  Ned.register('text',
    {
      name: 'Text box',
      unlocks: '~55–65% of marks',
      samples: [
        { label: 'Recall (1 mark)',
          question: { text: 'Name the fraction with the smallest molecules.', marks: 1, config: { multiline: false, size: 'medium' } },
          answer: { points: [{ alts: ['refinery gas'] }], need: 1 } },
        { label: 'One of a list (1 mark)',
          question: { text: 'Give one example of a change of state which does not involve boiling or evaporation.', marks: 1, config: { multiline: false, size: 'medium' } },
          answer: { points: [{ alts: ['condensation', 'freezing', 'solidification', 'melting', 'sublimation'] }], need: 1 } },
        { label: 'Two points (2 marks)',
          question: { text: 'State two ways in which evaporation is different from boiling.', marks: 2, config: { multiline: true, size: 'long' } },
          answer: { points: [{ alts: ['evaporation takes place at any temperature', 'boiling occurs at a fixed temperature'] }, { alts: ['evaporation takes place at the surface', 'boiling occurs throughout the liquid'] },
            { alts: ['no bubbles in evaporation', 'bubbles in boiling'], require: ['bubbles'] }], need: 2 } },
        { label: 'Formula (1 mark)',
          question: { text: 'Give the formula of sulfuric acid.', marks: 1, config: { multiline: false, size: 'medium' } },
          answer: { points: [{ alts: ['H2SO4'] }], need: 1 } },
        { label: 'Symbol equation with state symbols (3 marks)',
          question: { text: 'Write the balanced symbol equation, with state symbols, for the reaction of zinc with dilute hydrochloric acid.', marks: 3, config: { multiline: false, size: 'long' } },
          answer: { equation: 'Zn(s) + 2HCl(aq) → ZnCl2(aq) + H2(g)', states: true } },
        { label: 'Ionic half-equation (1 mark)',
          question: { text: 'Write the ionic half-equation for the reaction at the cathode when copper is deposited.', marks: 1, config: { multiline: false, size: 'medium' } },
          answer: { equation: 'Cu2+ + 2e- → Cu' } },
        { label: 'Word equation (2 marks)',
          question: { text: 'Write the word equation for aerobic respiration.', marks: 2, config: { multiline: false, size: 'long' } },
          answer: { equation: 'glucose + oxygen → carbon dioxide + water' } },
        { label: 'Logic expression (2 marks)',
          question: { text: 'Write the logic expression for: the alarm X sounds if the door A is open and the system B is on, or if the panic button C is pressed.', marks: 2, config: { multiline: false, size: 'long' } },
          answer: { logic: '(A AND B) OR C' } },
      ],
    },
    function (container, { question, value, onChange }) {
      const cfg = (question && question.config) || {};

      // a normal text box, like a word processor: Enter starts a new line, the box grows as you type.
      // Maths symbols come from the floating ∑ widget, which types them as text (x², H₂O, √, →).
      const width = { short: '16rem', medium: '28rem', long: '100%' }[cfg.size] || '28rem';
      const ta = Ned.el('textarea', { rows: cfg.multiline ? 3 : 1, class: 'ned-input ned-words', spellcheck: 'true',
        placeholder: 'Type your answer', style: 'display:block;width:' + width + ';max-width:100%;' });
      ta.value = Ned.plainText ? Ned.plainText(value && (value.latex || value.text)) : ((value && (value.latex || value.text)) || '');
      const fit = Ned.autoGrow(ta);
      Ned.smartLists(ta);
      const emit = () => { const t = ta.value; onChange(t.trim() === '' ? null : { latex: t }); };
      ta.addEventListener('input', emit);
      if (cfg.multiline) container.appendChild(Ned.listBar(ta));
      container.appendChild(ta);
      container.appendChild(Ned.el('p', { class: 'ned-note' },
        ['Type with your keyboard (Enter for a new line); use the floating \u2211 widget for symbols.']));
      return {
        update:  (v) => { ta.value = (v && (v.latex || v.text)) || ''; fit(); },
        clear:   () => { ta.value = ''; fit(); emit(); ta.focus(); },
        destroy: () => { container.innerHTML = ''; },
      };
    });
})();
