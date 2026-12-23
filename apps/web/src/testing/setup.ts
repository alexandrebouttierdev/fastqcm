import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { setDevicePreferences } from './device-preferences';

afterEach(cleanup);

// Une seconde, la valeur par défaut, ne suffit pas toujours sur une machine chargée.
configure({ asyncUtilTimeout: 5000 });

// Absent de jsdom, qui n'affiche rien.
Element.prototype.scrollIntoView = () => undefined;
window.scrollTo = () => undefined;
// Appareil en thème clair qui demande moins d'animations : Phaser n'est pas chargé dans ces tests.
beforeEach(() => {
  setDevicePreferences('(prefers-reduced-motion: reduce)');
});
