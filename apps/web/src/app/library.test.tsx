import 'fake-indexeddb/auto';
import { getLibrary, restoreItem } from '@fastqcm/application';
import { LocalDatabase, LocalLibraryStore } from '@fastqcm/data/local';
import { AppError, err } from '@fastqcm/domain';
import { SERIES_LIMITS } from '@fastqcm/json-contract';
import sampleSeries from '@fastqcm/json-contract/fixtures/v1/valid/complete.json' with { type: 'json' };
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryPanel, type LibraryServices } from '@/features/library';

// Placé dans src/app : seul ce dossier peut assembler l'interface et la base locale.
const downloadFile = vi.hoisted(() => vi.fn());
vi.mock('@/lib/download-file', () => ({ downloadFile }));

let database: LocalDatabase;
let services: LibraryServices;
const onPlay = vi.fn();
const onEditingChange = vi.fn();
const renderPanel = () =>
  render(<LibraryPanel services={services} onPlay={onPlay} onEditingChange={onEditingChange} />);

beforeEach(() => {
  downloadFile.mockReset();
  database = new LocalDatabase({ kind: 'guest' });
  services = {
    library: {
      store: new LocalLibraryStore(database),
      generateId: () => crypto.randomUUID(),
      now: () => new Date(),
    },
    requestPersistentStorage: vi.fn(() => Promise.resolve(true)),
    onError: vi.fn(),
  };
});

afterEach(async () => {
  await database.delete();
});

const title = sampleSeries.series.title;
const withTitle = (newTitle: string) => ({
  ...sampleSeries,
  series: { ...sampleSeries.series, title: newTitle },
});

function toFile(content: unknown, name = 'serie.json') {
  return new File([JSON.stringify(content)], name, { type: 'application/json' });
}

async function openImport() {
  // Après une erreur, l'écran de choix reste affiché.
  if (screen.queryByRole('heading', { name: 'Ajouter une série' }) === null) {
    await userEvent.click(await screen.findByRole('button', { name: 'Importer / Créer' }));
  }
}

async function choose(file: File) {
  await openImport();
  await userEvent.upload(screen.getByLabelText('Importer une série (fichier .json)'), file, {
    applyAccept: false,
  });
}

async function save(button: string, theme = 'Culture', subtheme = 'Divers') {
  await userEvent.type(await screen.findByLabelText('Thème'), theme);
  await userEvent.type(screen.getByLabelText('Sous-thème'), subtheme);
  await userEvent.click(screen.getByRole('button', { name: button }));
  await screen.findByText('La série est enregistrée.');
}

describe('LibraryPanel', () => {
  it('warns that the data only exists in this browser', async () => {
    renderPanel();

    expect(await screen.findByText('Aucune série pour le moment.')).toBeVisible();
    expect(screen.getByText(/uniquement dans ce navigateur/)).toBeVisible();
  });

  it('imports a series after confirmation, then exports it', async () => {
    renderPanel();

    await choose(toFile(sampleSeries));
    expect(await screen.findByRole('form', { name: title })).toHaveTextContent(
      '3 questions · Moyen',
    );
    expect(await database.series.count()).toBe(0);
    await userEvent.click(screen.getByText('Relire les questions et leurs réponses'));
    expect(screen.getByText('Rome')).toHaveTextContent('Rome (bonne réponse)');
    expect(screen.getByText('Milan')).not.toHaveTextContent('bonne réponse');
    await save('Ajouter');

    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Culture' })).toBeVisible();
    expect(screen.getByRole('listitem')).toHaveTextContent(`${title}3 questions · Moyen`);
    expect(services.requestPersistentStorage).toHaveBeenCalledOnce();

    await userEvent.click(screen.getByRole('button', { name: `Exporter ${title}` }));
    await waitFor(() => {
      expect(downloadFile).toHaveBeenCalledWith(
        'révisions-générales.json',
        'application/json',
        expect.anything(),
      );
    });
  });

  it('replaces or copies a series already present', async () => {
    renderPanel();
    await choose(toFile(sampleSeries));
    await save('Ajouter');

    await choose(toFile(sampleSeries));
    const exact = await screen.findByRole('form');
    expect(exact).toHaveTextContent('Cette série est déjà dans votre bibliothèque.');
    expect(within(exact).queryByRole('button', { name: 'Remplacer sur place' })).toBeNull();
    await userEvent.click(within(exact).getByRole('button', { name: 'Ignorer' }));
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.getByRole('listitem')).toBeVisible();

    await choose(toFile(withTitle('Titre corrigé')));
    await userEvent.click(await screen.findByRole('button', { name: 'Remplacer sur place' }));
    await waitFor(() => {
      expect(screen.getByRole('listitem')).toHaveTextContent('Titre corrigé');
    });
    expect(screen.getByRole('listitem')).toHaveTextContent('version 2');

    await choose(toFile(withTitle('Titre corrigé')));
    await save('Importer comme copie', 'culture', 'Autres');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByRole('heading', { name: 'Culture' })).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Autres' })).toBeVisible();
  });

  it('shows the warnings of a file', async () => {
    const series = structuredClone(sampleSeries);
    series.series.questions.forEach((question) => (question.category_ids = []));
    renderPanel();

    await choose(toFile(series));

    expect(await screen.findByText('catégorie 1 : catégorie inutilisée')).toBeVisible();
  });

  it('locates the errors of an invalid file and limits their number', async () => {
    const invalid = structuredClone(sampleSeries);
    const [question] = invalid.series.questions;
    if (question === undefined) throw new Error('Missing question');
    question.text = '';
    renderPanel();

    await choose(toFile(invalid));
    expect(await screen.findByText(/^question 1 › text/)).toHaveTextContent(
      'valeur trop petite ou trop courte',
    );
    expect(screen.queryByRole('form')).toBeNull();

    question.category_ids = Array.from({ length: 30 }, () => 'x');
    await choose(toFile(invalid));
    expect(await screen.findByText(/^et \d+ autres erreurs$/)).toBeVisible();
    expect(services.onError).not.toHaveBeenCalled();
  });

  it('refuses an oversized file without reading it', async () => {
    const file = toFile(sampleSeries);
    const read = vi.spyOn(file, 'arrayBuffer');
    Object.defineProperty(file, 'size', { value: SERIES_LIMITS.fileBytes + 1 });
    renderPanel();

    await choose(file);

    expect(await screen.findByRole('alert')).toHaveTextContent('Le fichier dépasse 10 Mo.');
    expect(read).not.toHaveBeenCalled();
  });

  it('keeps the preview when the destination is refused', async () => {
    renderPanel();
    await choose(toFile(sampleSeries));
    await userEvent.type(await screen.findByLabelText('Thème'), ' ');
    await userEvent.type(screen.getByLabelText('Sous-thème'), 'Divers');

    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('de 1 à 100 caractères');
    expect(screen.getByRole('form')).toBeVisible();
  });

  it('shows and reports a storage failure', async () => {
    const failure = new AppError('library_store/failed');
    vi.spyOn(services.library.store, 'read').mockResolvedValue(err(failure));

    renderPanel();

    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(services.onError).toHaveBeenCalledWith(failure);
  });

  it('stays usable after an unexpected failure', async () => {
    const file = toFile(sampleSeries);
    const failure = new Error('file moved');
    vi.spyOn(file, 'arrayBuffer').mockRejectedValue(failure);
    renderPanel();

    await choose(file);

    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(services.onError).toHaveBeenCalledWith(failure);
    expect(screen.getByLabelText('Importer une série (fichier .json)')).toBeEnabled();
  });
});

describe('managing the library', () => {
  async function importSample() {
    renderPanel();
    await choose(toFile(sampleSeries));
    await save('Ajouter');
  }
  const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
  const replace = async (label: string | RegExp, value: string) => {
    const field = screen.getByLabelText(label);
    await userEvent.clear(field);
    if (value !== '') await userEvent.type(field, value);
  };

  it('moves a series to the bin after confirmation, then restores it', async () => {
    await importSample();
    await click(`Supprimer ${title}`);
    expect(screen.getByRole('button', { name: 'Garder la série' })).toHaveFocus();
    await click('Garder la série');
    await click(`Supprimer ${title}`);
    await click('Mettre à la corbeille');

    expect(await screen.findByText(`« ${title} » est dans la corbeille.`)).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Culture' })).toBeNull();
    expect(screen.queryByRole('button', { name: `Jouer ${title}` })).toBeNull();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Mes séries' })).toHaveFocus();
    });

    await userEvent.click(screen.getByText('Corbeille (1)'));
    await click(`Restaurer ${title}`);
    expect(await screen.findByRole('button', { name: `Jouer ${title}` })).toBeVisible();
    expect(screen.queryByText(/^Corbeille/)).toBeNull();
  });

  it('deletes a series forever after a second confirmation', async () => {
    await importSample();
    await click(`Supprimer ${title}`);
    await click('Mettre à la corbeille');
    await userEvent.click(await screen.findByText('Corbeille (1)'));
    await click(`Supprimer définitivement ${title}`);
    expect(screen.getByText(/toutes vos parties sur cette série seront effacées/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Garder dans la corbeille' })).toHaveFocus();
    await click('Garder dans la corbeille');
    expect(screen.getByRole('button', { name: `Restaurer ${title}` })).toBeVisible();

    await click(`Supprimer définitivement ${title}`);
    await click('Supprimer définitivement');

    expect(await screen.findByText(`« ${title} » est supprimée définitivement.`)).toBeVisible();
    expect(screen.queryByText(/^Corbeille/)).toBeNull();
  });

  it('keeps a series restored elsewhere', async () => {
    await importSample();
    await click(`Supprimer ${title}`);
    await click('Mettre à la corbeille');
    await userEvent.click(await screen.findByText('Corbeille (1)'));
    await click(`Supprimer définitivement ${title}`);
    const { library } = services;
    const overview = await getLibrary(library);
    const id = overview.ok ? (overview.value.archived.series[0]?.id ?? '') : '';
    await restoreItem(library, { kind: 'series', id });
    await click('Supprimer définitivement');

    expect(await screen.findByRole('alert')).toHaveTextContent('Rien n’a été supprimé.');
  });

  it('edits a series in a new version', async () => {
    await importSample();
    await click(`Modifier ${title}`);
    expect(await screen.findByRole('heading', { name: 'Modifier la série' })).toHaveFocus();
    expect(onEditingChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();

    await replace('Titre', 'Titre modifié');
    await replace('Thème', 'Sciences');
    await replace(/^Description/, 'Une description');
    await replace('Seuil de réussite (%)', '60');
    await userEvent.selectOptions(screen.getByLabelText('Difficulté'), 'Difficile');
    await click(/^1\. Quelle est/);
    await replace('Question', 'Capitale de la France ?');
    await click('Ajouter une réponse');
    await userEvent.type(screen.getByLabelText('Réponse 4'), 'Paris');
    await userEvent.click(screen.getByLabelText('Réponse 4 : bonne réponse'));
    await click('Retirer la réponse 1');
    await replace(/^Explication/, 'Depuis longtemps.');
    await click('Ajouter une question');
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'Vrai/Faux');
    await userEvent.type(screen.getByLabelText('Question'), 'La Terre est ronde.');
    expect(screen.queryByRole('button', { name: 'Ajouter une réponse' })).toBeNull();
    await click('Enregistrer');

    expect(await screen.findByText('La série est enregistrée.')).toBeVisible();
    expect(onEditingChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('heading', { name: 'Sciences' })).toBeVisible();
    expect(screen.getByRole('listitem')).toHaveTextContent('4 questions · Difficile · version 2');
    const contents = await database.seriesContents.toArray();
    const content = contents.find((item) => item.title === 'Titre modifié');
    expect(content).toMatchObject({ description: 'Une description', passThreshold: 60 });
    expect(content?.questions[0]).toMatchObject({
      text: 'Capitale de la France ?',
      explanation: 'Depuis longtemps.',
    });
    expect(
      content?.questions[0]?.answers.filter(({ isCorrect }) => isCorrect).map(({ text }) => text),
    ).toEqual(['Paris']);
    expect(content?.questions[3]?.answers.map(({ text }) => text)).toEqual(['Vrai', 'Faux']);
  });

  it('lists the errors of an edited series and warns before losing changes', async () => {
    await importSample();
    await click(`Modifier ${title}`);
    await screen.findByRole('heading', { name: 'Modifier la série' });
    await replace('Titre', '');
    await click('Ajouter une question');
    await click('Enregistrer');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Rien n’a été enregistré.');
    expect(alert).toHaveTextContent('titre : valeur trop petite ou trop courte');
    expect(alert).toHaveTextContent('question 4 › réponse 2 › texte');
    expect(screen.queryByRole('button', { name: 'Copier les erreurs pour l’IA' })).toBeNull();
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);

    await click('Retirer la question');
    await click('Garder la question');
    await click('Retirer la question');
    await click('Retirer la question');
    await click('Retour à la bibliothèque');
    await click('Continuer la modification');
    await click('Retour à la bibliothèque');
    await click('Quitter sans enregistrer');
    expect(screen.getByRole('listitem')).toHaveTextContent(`${title}3 questions`);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('neither saves on Enter nor loses answers when the type changes back', async () => {
    await importSample();
    await click(`Modifier ${title}`);
    await screen.findByRole('heading', { name: 'Modifier la série' });
    await replace('Titre', 'Brouillon{Enter}');
    expect(screen.getByRole('heading', { name: 'Modifier la série' })).toBeVisible();

    await click(/^1\. Quelle est/);
    const type = screen.getByLabelText('Type');
    await userEvent.selectOptions(type, 'Vrai/Faux');
    expect(screen.getByLabelText('Réponse 1')).toHaveValue('Vrai');
    await userEvent.selectOptions(type, 'Réponse unique');

    expect(screen.getByLabelText('Réponse 1')).toHaveValue('Rome');
    expect(screen.getByLabelText('Réponse 1 : bonne réponse')).toBeChecked();
    expect(screen.getByLabelText('Réponse 3')).toHaveValue('Turin');
  });

  it('closes the editor directly when nothing changed', async () => {
    await importSample();
    await click(`Modifier ${title}`);
    await screen.findByRole('heading', { name: 'Modifier la série' });
    await click('Retour à la bibliothèque');
    expect(screen.getByRole('button', { name: `Jouer ${title}` })).toBeVisible();
  });

  it('reports a failure of each action', async () => {
    await importSample();
    const failure = new AppError('library_store/failed');
    vi.spyOn(services.library.store, 'read').mockResolvedValue(err(failure));
    await click(`Modifier ${title}`);
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    vi.spyOn(services.library.store, 'write').mockResolvedValue(err(failure));
    await click(`Supprimer ${title}`);
    await click('Mettre à la corbeille');
    await waitFor(() => {
      expect(services.onError).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByText(title)).toBeVisible();
  });
});

describe('creating a series with an AI', () => {
  async function openGuide() {
    // Installe un presse-papiers, que jsdom ne fournit pas.
    userEvent.setup();
    renderPanel();
    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter ma première série' }));
    expect(screen.getByRole('heading', { name: 'Ajouter une série' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: /^Créer avec une IA/ }));
    expect(screen.getByRole('heading', { name: 'Créer un QCM avec une IA' })).toHaveFocus();
  }
  const paste = async (reply: string) => {
    const field = screen.getByRole('textbox', { name: /^Pas de fichier/ });
    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste(reply);
    await userEvent.click(screen.getByRole('button', { name: 'Vérifier la réponse' }));
  };

  it('keeps what was typed when leaving the guide', async () => {
    await openGuide();
    const subject = () => screen.getByRole('textbox', { name: /^Sujet et niveau/ });
    await userEvent.type(subject(), 'Les volcans');
    await userEvent.click(screen.getByRole('button', { name: 'Retour au choix de l’import' }));
    await userEvent.click(screen.getByRole('button', { name: /^Créer avec une IA/ }));

    expect(subject()).toHaveValue('Les volcans');
  });

  it('copies the request, then imports the reply', async () => {
    await openGuide();
    const copy = screen.getByRole('button', { name: 'Copier la demande' });
    await userEvent.click(copy);
    expect(screen.queryByText(/^Copié/)).toBeNull();

    await userEvent.type(screen.getByRole('textbox', { name: /^Sujet et niveau/ }), 'Les volcans');
    const count = screen.getByRole('spinbutton', { name: 'Questions' });
    await userEvent.clear(count);
    await userEvent.type(count, '25');
    expect(screen.getByText(/risque de couper sa réponse/)).toBeVisible();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Difficulté' }), 'Facile');
    await userEvent.click(screen.getByText('Titre et chronomètre'));
    await userEvent.type(screen.getByRole('textbox', { name: /^Titre/ }), 'Volcans');
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: /^Chronomètre/ }),
      'Par question',
    );
    const seconds = screen.getByRole('spinbutton', { name: 'Durée en secondes' });
    await userEvent.clear(seconds);
    await userEvent.type(seconds, '45');
    await userEvent.click(copy);

    expect(await screen.findByText(/^Copié/)).toBeVisible();
    const request = await navigator.clipboard.readText();
    expect(request).toContain('- Sujet et consignes : Les volcans\n- Titre : Volcans\n');
    expect(request).toContain('- Nombre de questions : 25\n- Difficulté : facile');
    expect(request).toContain('{"mode":"per_question","seconds":45}');
    expect(request).toContain('# Règles de génération de QCM pour FastQcm');

    // Changer la demande périme le texte copié.
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /^Chronomètre/ }), 'Aucun');
    expect(screen.queryByText(/^Copié/)).toBeNull();

    await paste(`Voici :\n\`\`\`json\n${JSON.stringify(sampleSeries)}\n\`\`\``);
    expect(await screen.findByRole('form', { name: title })).toBeVisible();
    await save('Ajouter');
    expect(screen.getByRole('button', { name: `Jouer ${title}` })).toBeVisible();
  });

  it('imports first the file given by the AI', async () => {
    await openGuide();
    const file = screen.getByLabelText('Importer une série (fichier .json)');
    const reply = screen.getByRole('textbox', { name: /^Pas de fichier/ });
    expect(file.compareDocumentPosition(reply)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    await userEvent.upload(file, toFile(sampleSeries, 'qcm.json'));
    expect(await screen.findByRole('form', { name: title })).toBeVisible();
  });

  it('shows the request when the browser refuses to copy', async () => {
    await openGuide();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await userEvent.type(screen.getByRole('textbox', { name: /^Sujet et niveau/ }), 'Les volcans');
    await userEvent.click(screen.getByRole('button', { name: 'Copier la demande' }));

    expect(await screen.findByText(/^La copie automatique a échoué/)).toBeVisible();
    const text = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Texte à copier' });
    expect(text.value).toContain('Les volcans');
    await userEvent.click(text);
    expect(text.selectionEnd).toBe(text.value.length);
  });

  it('prepares a correction message from the errors', async () => {
    await openGuide();
    await paste('{"schema_version": 1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Copiez tout le bloc de code');
    expect(screen.queryByRole('button', { name: 'Copier les erreurs pour l’IA' })).toBeNull();

    await paste(JSON.stringify({ ...sampleSeries, series_id: 'x' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Copier les erreurs pour l’IA' }),
    );
    expect(await navigator.clipboard.readText()).toContain('- series_id : format incorrect');

    await userEvent.click(screen.getByRole('button', { name: 'Retour au choix de l’import' }));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole('button', { name: 'Retour à la bibliothèque' }));
    expect(screen.getByText('Aucune série pour le moment.')).toBeVisible();
  });
});
