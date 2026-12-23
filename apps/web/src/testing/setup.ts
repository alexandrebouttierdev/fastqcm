import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// Une seconde, la valeur par défaut, ne suffit pas toujours sur une machine chargée.
configure({ asyncUtilTimeout: 5000 });

// Absent de jsdom, qui n'affiche rien.
Element.prototype.scrollIntoView = () => undefined;
window.scrollTo = () => undefined;
