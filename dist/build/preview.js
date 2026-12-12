import { mountKitchen } from '../diorama.js?v=kitchen-studio';
import { kitchenAppearance, paintKitchenAppearance } from '../kitchen-appearance.js';
import { portfolioContent } from '../portfolio-content.js';
import { sandboxLayout, studioStarter } from './sandbox.js';

const saved = sessionStorage.getItem('kitchen-studio-preview');
const layout = saved ? sandboxLayout(JSON.parse(saved)) : studioStarter();
const appearance = kitchenAppearance(layout.appearance);
paintKitchenAppearance(document.body, appearance);
mountKitchen(document.querySelector('.workstation'), document.querySelector('#motion'), {
  layout, appearance, content: portfolioContent(layout), sandbox: true,
});

function returnToEditor() {
  if (parent === window) location.href = './';
  else parent.postMessage('kitchen-studio-exit-preview', location.origin);
}
document.querySelector('#preview-back').addEventListener('click', returnToEditor);
document.addEventListener('keydown', event => { if (event.key === 'Escape') returnToEditor(); });
