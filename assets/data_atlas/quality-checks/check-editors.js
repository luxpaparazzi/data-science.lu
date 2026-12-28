async () => {
  // Keep the system clipboard untouched while testing actual Copy buttons.
  let clipboard = '';
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {writeText: async text => { clipboard = text; }},
  });
  const boxes = [...document.querySelectorAll('.snippet')];

  for (const box of boxes) {
    const host = box.closest('.atlasSplit') || box;
    const button = name => host.querySelector('.' + name + 'Snippet');
    const expect = (condition, detail) => {
      if (!condition) throw Error(host.querySelector('.codehead b').textContent + ' · ' + detail);
    };
    const source = box.querySelector(':scope > pre code').textContent.trimEnd();
    const setup = box.querySelector('.inputs pre code')?.textContent.trimEnd();
    const original = [setup, source].filter(Boolean).join('\n\n');
    expect(!box.querySelector('.inputs')?.open, 'Setup starts open');
    const figure = box.parentElement.querySelector(".resultPane").querySelector('.savedOutput');
    expect(!box.querySelector('a[href*="population_plots/"]'), 'Plot download');
    expect(!figure || figure.querySelectorAll('img').length === 1, 'Duplicate figure');
    button('edit').click();
    const code = box.querySelector(':scope > textarea');
    const inputs = box.querySelector('.inputs textarea');
    expect(code?.value.trimEnd() === source, 'Main text differs');
    expect(inputs?.value.trimEnd() === setup, 'Setup differs');

    for (const field of [code, inputs].filter(Boolean)) {
      field.value = field === code ? 'changed code' : 'changed setup';
      field.dispatchEvent(new Event('input'));
    }
    const result = box.parentElement.querySelector(".resultPane").querySelector('.originalResult');
    expect(!figure || figure.hidden, 'Stale chart after editing');
    expect(!result.querySelector('img, a[download]'), 'Second result after code');
    expect(result.matches('.originalResult') && result.hidden, 'Stale result visible');
    button('copy').click();
    await Promise.resolve();
    const draft = [inputs?.value, code.value].filter(Boolean).join('\n\n');
    expect(clipboard === draft, 'Copy missed an edit');

    button('reset').click();
    expect(!figure || !figure.hidden, 'Missing figure after reset');
    expect(!box.querySelector('textarea') && !result.hidden, 'Reset failed');
    expect(!box.querySelector('.inputs')?.open && !button('edit').hidden, 'Controls stale');
    button('copy').click();
    await Promise.resolve();
    expect(clipboard.trimEnd() === original, 'Original copy lost');
  }
  if (document.querySelector('.luPlot, a[href*="population_plots/"]')) {
    throw Error('A plot was repeated outside the output area or offered for download.');
  }
  return boxes.length;
}
