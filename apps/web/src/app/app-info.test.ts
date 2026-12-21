import { describe, expect, it } from 'vitest';
import { appInfo } from './app-info';

describe('appInfo', () => {
  it('exposes the initial product metadata', () => {
    expect(appInfo).toEqual({
      name: 'FastQcm',
      version: '0.1.0',
      language: 'fr',
    });
  });
});
