import isEqual from 'lodash/isEqual';
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router';
import type { AnyObjectSchema, InferType, Schema } from 'yup';

export type SearchParamsPatch<T> = { [K in keyof T]?: T[K] | null };

export interface SetSearchParamsOptions {
  /** Replaces the current history entry instead of pushing a new one. */
  replace?: boolean;
}

export interface UseSchemaSearchParamsReturn<T> {
  /** Values of the schema fields, parsed from the URL. Missing or invalid values fall back to the defaults. */
  queryParams: T;
  /** Defaults declared in the schema. */
  defaultValues: T;
  /** Updates the given fields in the URL. Other fields and non-schema params stay as they are. */
  setParams: (
    patch: SearchParamsPatch<T>,
    options?: SetSearchParamsOptions,
  ) => void;
}

const getField = (schema: AnyObjectSchema, key: string) =>
  schema.fields[key] as Schema;

const checkIsArrayField = (field: Schema) => field.type === 'array';

const checkIsEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

const serialize = (value: unknown) =>
  value instanceof Date ? value.toISOString() : String(value);

const parseSearchParams = (
  schema: AnyObjectSchema,
  searchParams: URLSearchParams,
  defaultValues: Record<string, unknown>,
) => {
  const result: Record<string, unknown> = {};

  for (const key of Object.keys(schema.fields)) {
    const field = getField(schema, key);
    const raw = checkIsArrayField(field)
      ? searchParams.getAll(key)
      : searchParams.get(key);

    if (checkIsEmpty(raw)) {
      result[key] = defaultValues[key];
      continue;
    }

    try {
      result[key] = field.validateSync(raw);
    } catch {
      // A hand-edited or stale URL must not break the page.
      result[key] = defaultValues[key];
    }
  }

  return result;
};

/**
 * Syncs the fields of a yup object schema with the URL search params.
 *
 * Pass a schema defined at module level so its reference is stable.
 * Empty values (`undefined`, `null`, `''`, `[]`) and values equal to the default
 * are removed from the URL. Because of that, a field with a non-empty default
 * can't be cleared through the URL; give it an empty default if "none" is valid.
 */
export const useSchemaSearchParams = <S extends AnyObjectSchema>(
  schema: S,
): UseSchemaSearchParamsReturn<InferType<S>> => {
  const [searchParams, setSearchParams] = useSearchParams();

  const defaultValues = useMemo(
    () => schema.getDefault() as InferType<S>,
    [schema],
  );

  const search = searchParams.toString();

  // react-router's functional update reads the last rendered params, so two
  // calls in one tick would overwrite each other. Build on the latest write instead.
  const latestRef = useRef(searchParams);

  useLayoutEffect(() => {
    latestRef.current = searchParams;
  }, [searchParams]);

  const queryParams = useMemo(
    () =>
      parseSearchParams(
        schema,
        new URLSearchParams(search),
        defaultValues,
      ) as InferType<S>,
    [schema, search, defaultValues],
  );

  const setParams = useCallback(
    (
      patch: SearchParamsPatch<InferType<S>>,
      options?: SetSearchParamsOptions,
    ) => {
      const next = new URLSearchParams(latestRef.current);

      for (const [key, value] of Object.entries(patch)) {
        if (!(key in schema.fields)) continue;

        next.delete(key);

        if (checkIsEmpty(value)) continue;
        if (isEqual(value, defaultValues[key])) continue;

        if (!Array.isArray(value)) {
          next.set(key, serialize(value));
          continue;
        }
        for (const item of value) {
          if (checkIsEmpty(item)) continue;
          next.append(key, serialize(item));
        }
      }

      latestRef.current = next;
      setSearchParams(next, { replace: options?.replace });
    },
    [schema, defaultValues, setSearchParams],
  );

  return useMemo(
    () => ({ queryParams, defaultValues, setParams }),
    [queryParams, defaultValues, setParams],
  );
};
