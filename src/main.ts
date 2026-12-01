import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-sans/latin-400.css';
import './style.css';
import { teras } from './model/teras';
import { makeViewer } from './render/viewer';
import type { LightingPreset } from './render/viewer';

const host = document.querySelector<HTMLElement>('#scene')!;
const viewport = document.querySelector<HTMLElement>('#viewport')!;
const status = document.querySelector<HTMLElement>('#scene-status')!;
const cutaway = document.querySelector<HTMLButtonElement>('#cutaway')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const zoomIn = document.querySelector<HTMLButtonElement>('#zoom-in')!;
const zoomOut = document.querySelector<HTMLButtonElement>('#zoom-out')!;
const lightingButtons = {
  day: document.querySelector<HTMLButtonElement>('#day')!,
  dusk: document.querySelector<HTMLButtonElement>('#dusk')!,
};
const lightingPresets = Object.keys(lightingButtons) as LightingPreset[];
const buttons = [cutaway, reset, zoomIn, zoomOut, ...Object.values(lightingButtons)];
const diagnostics = new URLSearchParams(location.search).has('diagnostics');

declare global {
  interface Window {
    terasDiagnostics?: ReturnType<typeof makeViewer>['readDiagnostics'];
  }
}

function report(message: string) {
  status.textContent = message;
  status.hidden = !message;
  viewport.setAttribute('aria-busy', 'false');
}

requestAnimationFrame(() => {
  setTimeout(() => {
    if (teras.buildings.length === 0) {
      report('This property has no buildings to show.');
      return;
    }
    try {
      const viewer = makeViewer(
        host, teras,
        (active) => cutaway.setAttribute('aria-pressed', String(active)),
        ({ canIn, canOut }) => { zoomIn.disabled = !canIn; zoomOut.disabled = !canOut; },
        (lost) => {
          buttons.forEach((button) => { button.disabled = lost; });
          report(lost ? 'The graphics connection was lost. Reload the page if it does not recover.' : '');
        },
        () => {
          buttons.forEach((button) => { button.disabled = false; });
          report('');
        },
        diagnostics,
      );
      cutaway.addEventListener('click', viewer.toggleCutaway);
      reset.addEventListener('click', viewer.reset);
      zoomIn.addEventListener('click', viewer.zoomIn);
      zoomOut.addEventListener('click', viewer.zoomOut);
      lightingPresets.forEach((preset) => {
        lightingButtons[preset].addEventListener('click', () => {
          viewer.setLighting(preset);
          viewport.dataset.lighting = preset;
          lightingPresets.forEach((option) => lightingButtons[option].setAttribute('aria-pressed', String(option === preset)));
        });
      });
      if (diagnostics) window.terasDiagnostics = viewer.readDiagnostics;
    } catch (error) {
      console.error('Unable to start the property viewer', error);
      report('The 3D viewer could not start. Open this page in a browser with WebGL 2 enabled.');
    }
  }, 0);
});
