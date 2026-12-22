/** Avertissement exigé par l'ADR-0013, tant que les séries n'existent que sur l'appareil. */
export function StorageNotice() {
  return (
    <div className="text-[15px] text-muted">
      <p>Vos séries sont enregistrées uniquement dans ce navigateur.</p>
      <details>
        <summary className="flex min-h-6 w-fit cursor-pointer items-center font-bold text-ink underline underline-offset-4">
          Éviter de les perdre
        </summary>
        <p className="mt-1">
          Elles disparaissent si vous effacez ses données ou utilisez la navigation privée, et toute
          personne qui l’utilise peut les lire. Exportez celles que vous voulez conserver.
        </p>
      </details>
    </div>
  );
}
