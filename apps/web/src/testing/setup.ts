import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// Absent de jsdom, qui n'affiche rien.
Element.prototype.scrollIntoView = () => undefined;
