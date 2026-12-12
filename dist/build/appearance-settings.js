import { appearanceGroups, appearancePresets, kitchenAppearance } from '../kitchen-appearance.js';

export function renderAppearanceSettings(container, saved, preview, commit, studio = false) {
  let settings = kitchenAppearance(saved);
  const controls = new Map();
  const preset = document.createElement('select');
  preset.setAttribute('aria-label', 'Background preset');
  const custom = new Option('Custom', '');
  custom.disabled = true;
  preset.append(custom);
  for (const [id, { label }] of Object.entries(appearancePresets)) {
    preset.append(new Option(label, id));
  }

  function updatePreset() {
    const match = Object.entries(appearancePresets).find(([, entry]) =>
      Object.keys(settings).every(key => entry.settings[key] === settings[key]));
    preset.value = match?.[0] ?? '';
  }

  function updateTiles() {
    for (const key of ['tileSize', 'tileLine', 'tileOpacity']) controls.get(key).input.disabled = !settings.tiles;
  }

  function choosePreset() {
    const entry = appearancePresets[preset.value];
    if (!entry) return;
    settings = { ...entry.settings };
    for (const [key, { input, value, suffix }] of controls) {
      if (input.type === 'checkbox') input.checked = settings[key];
      else input.value = settings[key];
      if (value) value.textContent = settings[key] + suffix;
    }
    updateTiles();
    preview(settings);
    commit(settings);
  }

  preset.addEventListener('change', choosePreset);
  updatePreset();
  container.replaceChildren(preset);

  for (const [title, fields] of appearanceGroups) {
    if (title === (studio ? 'Typography' : 'Lighting')) continue;
    const group = document.createElement('fieldset');
    group.className = 'appearance-fields';
    const legend = document.createElement('legend');
    legend.textContent = title;
    group.append(legend);

    for (const [key, name, type, min, max, step, suffix] of fields) {
      const label = document.createElement('label');
      label.textContent = name;
      const input = document.createElement('input');
      input.type = type;
      input.name = key;
      let value;
      if (type === 'checkbox') input.checked = settings[key];
      else input.value = settings[key];
      if (type === 'range') {
        Object.assign(input, { min, max, step, value: settings[key] });
        value = document.createElement('span');
        value.className = 'appearance-value';
        value.setAttribute('aria-hidden', 'true');
        value.textContent = settings[key] + suffix;
        label.className = 'appearance-range';
        label.append(value);
      }
      label.append(input);
      controls.set(key, { input, value, suffix });

      input.addEventListener('input', () => {
        const current = type === 'checkbox' ? input.checked : type === 'range' ? input.valueAsNumber : input.value;
        settings = { ...settings, [key]: current };
        if (value) value.textContent = current + suffix;
        updatePreset();
        updateTiles();
        preview(settings);
      });
      input.addEventListener('change', () => commit(settings));
      group.append(label);
    }
    container.append(group);
  }
  updateTiles();
}
