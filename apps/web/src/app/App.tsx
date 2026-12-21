import { appInfo } from './app-info';

export function App() {
  return (
    <main className="startup-shell">
      <section className="startup-panel" aria-labelledby="app-title">
        <p className="startup-eyebrow">Socle technique initial</p>
        <h1 id="app-title">{appInfo.name}</h1>
        <p className="startup-description">
          L'application est initialisée. Les interfaces produit seront intégrées après validation
          de la direction artistique et du Design System.
        </p>
        <span className="startup-version">Version {appInfo.version}</span>
      </section>
    </main>
  );
}
