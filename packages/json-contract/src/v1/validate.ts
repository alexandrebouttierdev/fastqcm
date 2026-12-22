import { err, ok, type Result } from '@fastqcm/domain';
import type { z } from 'zod';
import type { ContractIssue, ContractIssueCode } from '../issues.ts';
import { findInvariantIssues } from './invariants.ts';
import { seriesDocumentSchemaV1, type SeriesDocumentV1 } from './schema.ts';

/** Les invariants supposent une structure valide : ils ne sont vérifiés qu'ensuite. */
export function validateSeriesDocumentV1(
  value: unknown,
): Result<SeriesDocumentV1, readonly ContractIssue[]> {
  const parsed = safeParse(value);
  if (parsed === undefined) {
    return err([{ code: 'too_large', path: [] }]);
  }
  if (!parsed.success) {
    return err(parsed.error.issues.flatMap((issue) => toContractIssues(issue, value)));
  }
  const issues = findInvariantIssues(parsed.data);
  return issues.length === 0 ? ok(parsed.data) : err(issues);
}

/** Zod épuise la pile d'appels au-delà d'environ cent mille anomalies dans une même liste. */
function safeParse(value: unknown) {
  try {
    return seriesDocumentSchemaV1.safeParse(value);
  } catch (error) {
    if (error instanceof RangeError) {
      return undefined;
    }
    throw error;
  }
}

function toContractIssues(issue: z.core.$ZodIssue, root: unknown): ContractIssue[] {
  const path = issue.path.map((segment) =>
    typeof segment === 'number' ? segment : String(segment),
  );
  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((key) => ({ code: 'unknown_property', path: [...path, key] }));
  }
  const code = valueAt(root, path) === undefined ? 'missing_property' : toIssueCode(issue);
  return [{ code, path }];
}

function toIssueCode(issue: z.core.$ZodIssue): ContractIssueCode {
  switch (issue.code) {
    case 'invalid_type':
      return 'invalid_type';
    case 'invalid_format':
      return 'invalid_format';
    case 'too_small':
      return 'too_small';
    case 'too_big':
      return 'too_large';
    case 'custom':
      return issue.params?.contractCode as ContractIssueCode;
    default:
      return 'invalid_value';
  }
}

function valueAt(root: unknown, path: readonly (string | number)[]): unknown {
  return path.reduce<unknown>(
    (value, segment) =>
      typeof value === 'object' && value !== null
        ? (value as Record<string | number, unknown>)[segment]
        : undefined,
    root,
  );
}
