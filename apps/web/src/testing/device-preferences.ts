/** Remplace `matchMedia`, absent de jsdom : seules les requêtes données sont vraies. */
export function setDevicePreferences(...trueQueries: readonly string[]) {
  window.matchMedia = (query) =>
    Object.assign(new EventTarget(), {
      media: query,
      matches: trueQueries.includes(query),
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    });
}
