import {
  err,
  isSameName,
  LibraryError,
  ok,
  parseItemDetails,
  type ItemDetails,
  type Result,
  type Series,
  type Subtheme,
  type Theme,
} from '@fastqcm/domain';
import type {
  LibraryDependencies,
  LibraryReader,
  LibraryStoreError,
  LibraryWriter,
} from './library-store.ts';

type Outcome<TValue> = Promise<Result<TValue, LibraryError | LibraryStoreError>>;

export async function createTheme(
  { store, generateId, now }: LibraryDependencies,
  input: ItemDetails,
): Outcome<Theme> {
  const details = parseItemDetails(input);
  if (!details.ok) {
    return details;
  }
  return store.write(async (writer) => {
    const themes = await writer.listThemes();
    if (isNameTaken(themes, details.value.name)) {
      return err(new LibraryError('library/name_taken'));
    }
    const date = now().toISOString();
    const theme: Theme = {
      id: generateId(),
      ...details.value,
      position: nextPosition(themes),
      createdAt: date,
      updatedAt: date,
    };
    await writer.putTheme(theme);
    return ok(theme);
  });
}

export async function createSubtheme(
  { store, generateId, now }: LibraryDependencies,
  { themeId, ...input }: ItemDetails & { readonly themeId: string },
): Outcome<Subtheme> {
  const details = parseItemDetails(input);
  if (!details.ok) {
    return details;
  }
  return store.write(async (writer) => {
    const theme = await findOpenTheme(writer, themeId);
    if (!theme.ok) {
      return theme;
    }
    const siblings = await listSiblings(writer, themeId);
    if (isNameTaken(siblings, details.value.name)) {
      return err(new LibraryError('library/name_taken'));
    }
    const date = now().toISOString();
    const subtheme: Subtheme = {
      id: generateId(),
      themeId,
      ...details.value,
      position: nextPosition(siblings),
      createdAt: date,
      updatedAt: date,
    };
    await writer.putSubtheme(subtheme);
    return ok(subtheme);
  });
}

/**
 * Retrouve par leurs noms un thème et son sous-thème, ou crée ceux qui manquent. Répéter l'appel
 * ne crée rien de plus.
 */
export async function ensureSubtheme(
  { store, generateId, now }: LibraryDependencies,
  names: { readonly themeName: string; readonly subthemeName: string },
): Outcome<Subtheme> {
  const themeDetails = parseItemDetails({ name: names.themeName });
  if (!themeDetails.ok) {
    return themeDetails;
  }
  const subthemeDetails = parseItemDetails({ name: names.subthemeName });
  if (!subthemeDetails.ok) {
    return subthemeDetails;
  }
  return store.write(async (writer) => {
    const date = now().toISOString();
    const dates = { createdAt: date, updatedAt: date };
    const themes = await writer.listThemes();
    let theme = themes.find(({ name }) => isSameName(name, themeDetails.value.name));
    if (theme === undefined) {
      theme = {
        id: generateId(),
        ...themeDetails.value,
        position: nextPosition(themes),
        ...dates,
      };
      await writer.putTheme(theme);
    }
    const siblings = await listSiblings(writer, theme.id);
    const existing = siblings.find(({ name }) => isSameName(name, subthemeDetails.value.name));
    if (theme.archivedAt !== undefined || existing?.archivedAt !== undefined) {
      return err(new LibraryError('library/archived_destination'));
    }
    if (existing !== undefined) {
      return ok(existing);
    }
    const subtheme: Subtheme = {
      id: generateId(),
      themeId: theme.id,
      ...subthemeDetails.value,
      position: nextPosition(siblings),
      ...dates,
    };
    await writer.putSubtheme(subtheme);
    return ok(subtheme);
  });
}

/** Remplace le nom et la description. */
export async function updateTheme(
  { store, now }: LibraryDependencies,
  { id, ...input }: ItemDetails & { readonly id: string },
): Outcome<Theme> {
  const details = parseItemDetails(input);
  if (!details.ok) {
    return details;
  }
  return store.write(async (writer) => {
    const theme = await writer.getTheme(id);
    if (theme === undefined) {
      return err(new LibraryError('library/not_found'));
    }
    if (isNameTaken(await writer.listThemes(), details.value.name, id)) {
      return err(new LibraryError('library/name_taken'));
    }
    const updated = withDetails(theme, details.value, now());
    await writer.putTheme(updated);
    return ok(updated);
  });
}

/** Remplace le nom et la description. */
export async function updateSubtheme(
  { store, now }: LibraryDependencies,
  { id, ...input }: ItemDetails & { readonly id: string },
): Outcome<Subtheme> {
  const details = parseItemDetails(input);
  if (!details.ok) {
    return details;
  }
  return store.write(async (writer) => {
    const subtheme = await writer.getSubtheme(id);
    if (subtheme === undefined) {
      return err(new LibraryError('library/not_found'));
    }
    if (isNameTaken(await listSiblings(writer, subtheme.themeId), details.value.name, id)) {
      return err(new LibraryError('library/name_taken'));
    }
    const updated = withDetails(subtheme, details.value, now());
    await writer.putSubtheme(updated);
    return ok(updated);
  });
}

export function moveSubtheme(
  { store, now }: LibraryDependencies,
  { id, themeId }: { readonly id: string; readonly themeId: string },
): Outcome<Subtheme> {
  return store.write(async (writer) => {
    const subtheme = await writer.getSubtheme(id);
    if (subtheme === undefined) {
      return err(new LibraryError('library/not_found'));
    }
    if (subtheme.themeId === themeId) {
      return ok(subtheme);
    }
    const theme = await findOpenTheme(writer, themeId);
    if (!theme.ok) {
      return theme;
    }
    const siblings = await listSiblings(writer, themeId);
    if (isNameTaken(siblings, subtheme.name)) {
      return err(new LibraryError('library/name_taken'));
    }
    const moved = {
      ...subtheme,
      themeId,
      position: nextPosition(siblings),
      updatedAt: now().toISOString(),
    };
    await writer.putSubtheme(moved);
    return ok(moved);
  });
}

export function moveSeries(
  { store, now }: LibraryDependencies,
  { id, subthemeId }: { readonly id: string; readonly subthemeId: string },
): Outcome<Series> {
  return store.write(async (writer) => {
    const series = await writer.getSeries(id);
    if (series === undefined) {
      return err(new LibraryError('library/not_found'));
    }
    if (series.subthemeId === subthemeId) {
      return ok(series);
    }
    const destination = await findOpenSubtheme(writer, subthemeId);
    if (!destination.ok) {
      return destination;
    }
    const moved = { ...series, subthemeId, updatedAt: now().toISOString() };
    await writer.putSeries(moved);
    return ok(moved);
  });
}

export interface LibraryItemReference {
  readonly kind: 'theme' | 'subtheme' | 'series';
  readonly id: string;
}

/** Masque l'élément et son contenu. Les éléments contenus ne sont pas modifiés (ADR-0014). */
export function archiveItem(
  dependencies: LibraryDependencies,
  reference: LibraryItemReference,
): Outcome<void> {
  return setArchived(dependencies, reference, true);
}

/** L'élément reste masqué tant que l'un de ses parents est archivé. */
export function restoreItem(
  dependencies: LibraryDependencies,
  reference: LibraryItemReference,
): Outcome<void> {
  return setArchived(dependencies, reference, false);
}

/**
 * Efface une série de la corbeille, avec ses versions et ses parties (ADR-0021). Une série restaurée
 * entre-temps, par exemple dans un autre onglet, est refusée.
 */
export function deleteArchivedSeries(
  { store }: Pick<LibraryDependencies, 'store'>,
  id: string,
): Outcome<void> {
  return store.write(async (writer) => {
    const series = await writer.getSeries(id);
    if (series === undefined) {
      return err(new LibraryError('library/not_found'));
    }
    if (series.archivedAt === undefined) {
      return err(new LibraryError('library/not_archived'));
    }
    await writer.deleteSeries(id);
    return ok(undefined);
  });
}

function setArchived(
  { store, now }: LibraryDependencies,
  { kind, id }: LibraryItemReference,
  isArchived: boolean,
): Outcome<void> {
  return store.write(async (writer) => {
    const date = now().toISOString();
    switch (kind) {
      case 'theme':
        return save(await writer.getTheme(id), (theme) => writer.putTheme(theme));
      case 'subtheme':
        return save(await writer.getSubtheme(id), (subtheme) => writer.putSubtheme(subtheme));
      case 'series':
        return save(await writer.getSeries(id), (series) => writer.putSeries(series));
    }

    async function save<TItem extends Archivable>(
      item: TItem | undefined,
      put: (item: TItem) => Promise<void>,
    ): Promise<Result<void, LibraryError>> {
      if (item === undefined) {
        return err(new LibraryError('library/not_found'));
      }
      if ((item.archivedAt !== undefined) !== isArchived) {
        const restored = { ...withoutArchive(item), updatedAt: date };
        await put(isArchived ? { ...restored, archivedAt: date } : restored);
      }
      return ok(undefined);
    }
  });
}

interface Archivable {
  readonly archivedAt?: string;
  readonly updatedAt: string;
}

export function withoutArchive<TItem extends Archivable>(item: TItem): TItem {
  const copy = { ...item };
  delete (copy as { archivedAt?: string }).archivedAt;
  return copy;
}

async function findOpenTheme(
  reader: LibraryReader,
  id: string,
): Promise<Result<Theme, LibraryError>> {
  const theme = await reader.getTheme(id);
  if (theme === undefined) {
    return err(new LibraryError('library/not_found'));
  }
  return theme.archivedAt === undefined
    ? ok(theme)
    : err(new LibraryError('library/archived_destination'));
}

/** Une série ne peut pas être placée là où elle serait immédiatement masquée. */
export async function findOpenSubtheme(
  reader: LibraryReader,
  id: string,
): Promise<Result<Subtheme, LibraryError>> {
  const subtheme = await reader.getSubtheme(id);
  if (subtheme === undefined) {
    return err(new LibraryError('library/not_found'));
  }
  const theme = await findOpenTheme(reader, subtheme.themeId);
  if (!theme.ok) {
    return theme;
  }
  return subtheme.archivedAt === undefined
    ? ok(subtheme)
    : err(new LibraryError('library/archived_destination'));
}

async function listSiblings(writer: LibraryWriter, themeId: string): Promise<Subtheme[]> {
  return (await writer.listSubthemes()).filter((subtheme) => subtheme.themeId === themeId);
}

/** Les éléments archivés gardent leur nom : les restaurer ne crée donc jamais de conflit. */
function isNameTaken(items: readonly Theme[], name: string, exceptId?: string): boolean {
  return items.some((item) => item.id !== exceptId && isSameName(item.name, name));
}

function nextPosition(items: readonly Theme[]): number {
  return items.reduce((next, item) => Math.max(next, item.position + 1), 0);
}

function withDetails<TItem extends Theme>(item: TItem, details: ItemDetails, date: Date): TItem {
  const copy = { ...item };
  delete (copy as { description?: string }).description;
  return { ...copy, ...details, updatedAt: date.toISOString() };
}
