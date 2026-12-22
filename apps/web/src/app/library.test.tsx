import 'fake-indexeddb/auto';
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

async function choose(file: File) {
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
    render(<LibraryPanel services={services} onPlay={onPlay} />);

    expect(await screen.findByText('Aucune série pour le moment.')).toBeVisible();
    expect(screen.getByText(/uniquement dans ce navigateur/)).toBeVisible();
  });

  it('imports a series after confirmation, then exports it', async () => {
    render(<LibraryPanel services={services} onPlay={onPlay} />);

    await choose(toFile(sampleSeries));
    expect(await screen.findByRole('form', { name: title })).toHaveTextContent(
      '3 questions · Moyen',
    );
    expect(await database.series.count()).toBe(0);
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
    render(<LibraryPanel services={services} onPlay={onPlay} />);
    await choose(toFile(sampleSeries));
    await save('Ajouter');

    await choose(toFile(sampleSeries));
    const exact = await screen.findByRole('form');
    expect(exact).toHaveTextContent('Cette série est déjà dans votre bibliothèque.');
    expect(within(exact).queryByRole('button', { name: 'Remplacer sur place' })).toBeNull();
    await userEvent.click(within(exact).getByRole('button', { name: 'Ignorer' }));
    expect(screen.queryByRole('form')).toBeNull();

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
    render(<LibraryPanel services={services} onPlay={onPlay} />);

    await choose(toFile(series));

    expect(await screen.findByText('catégorie 1 : catégorie inutilisée')).toBeVisible();
  });

  it('locates the errors of an invalid file and limits their number', async () => {
    const invalid = structuredClone(sampleSeries);
    const [question] = invalid.series.questions;
    if (question === undefined) throw new Error('Missing question');
    question.text = '';
    render(<LibraryPanel services={services} onPlay={onPlay} />);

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
    render(<LibraryPanel services={services} onPlay={onPlay} />);

    await choose(file);

    expect(await screen.findByRole('alert')).toHaveTextContent('Le fichier dépasse 10 Mo.');
    expect(read).not.toHaveBeenCalled();
  });

  it('keeps the preview when the destination is refused', async () => {
    render(<LibraryPanel services={services} onPlay={onPlay} />);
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

    render(<LibraryPanel services={services} onPlay={onPlay} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(services.onError).toHaveBeenCalledWith(failure);
  });

  it('stays usable after an unexpected failure', async () => {
    const file = toFile(sampleSeries);
    const failure = new Error('file moved');
    vi.spyOn(file, 'arrayBuffer').mockRejectedValue(failure);
    render(<LibraryPanel services={services} onPlay={onPlay} />);

    await choose(file);

    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(services.onError).toHaveBeenCalledWith(failure);
    expect(screen.getByLabelText('Importer une série (fichier .json)')).toBeEnabled();
  });
});
