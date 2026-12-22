/** Propose un fichier au téléchargement. */
export function downloadFile(name: string, type: string, bytes: Uint8Array<ArrayBuffer>): void {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Certains navigateurs lisent l'adresse après le clic.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
