# Enforcing boundaries

Without lint enforcement the architecture becomes a suggestion. Set this up on day one; during a migration, start rules at `warn` and flip to `error` once a layer is clean.

Check the installed versions first (`package.json`) — `eslint-plugin-boundaries` changed rule names across major versions (v5+ uses `boundaries/element-types`, `boundaries/entry-point`, `boundaries/no-unknown`). Adapt the config if the project is on an older version or still uses `.eslintrc`.

## Install

```bash
npm i -D eslint-plugin-boundaries eslint-import-resolver-typescript eslint-plugin-check-file
```

## tsconfig.json path aliases

```jsonc
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/app/*": ["src/app/*"],
      "@/pages/*": ["src/pages/*"],
      "@/widgets/*": ["src/widgets/*"],
      "@/features/*": ["src/features/*"],
      "@/entities/*": ["src/entities/*"],
      "@/shared/*": ["src/shared/*"]
    }
  }
}
```

Mirror these in the bundler (Vite: `vite-tsconfig-paths` plugin, or `resolve.alias`) and the test runner (Vitest inherits Vite; Jest needs `moduleNameMapper`).

## eslint.config.js (flat config)

```js
import boundaries from "eslint-plugin-boundaries";
import checkFile from "eslint-plugin-check-file";

export default [
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries, "check-file": checkFile },
    settings: {
      "import/resolver": { typescript: { alwaysTryTypes: true } },
      "boundaries/include": ["src/**/*"],
      "boundaries/elements": [
        { type: "app",      pattern: "src/app",                mode: "folder" },
        { type: "pages",    pattern: "src/pages/*",            mode: "folder", capture: ["slice"] },
        { type: "widgets",  pattern: "src/widgets/*",          mode: "folder", capture: ["slice"] },
        { type: "features", pattern: "src/features/*",         mode: "folder", capture: ["slice"] },
        { type: "entities", pattern: "src/entities/*",         mode: "folder", capture: ["slice"] },
        { type: "shared",   pattern: "src/shared/*",           mode: "folder", capture: ["segment"] },
      ],
    },
    rules: {
      // kebab-case for every file and folder (components and hooks included).
      // ignoreMiddleExtensions lets multi-dot names like cart-item.types.ts pass.
      "check-file/filename-naming-convention": ["error",
        { "src/**/*.{ts,tsx,js,jsx,css,scss}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true }],
      "check-file/folder-naming-convention": ["error",
        { "src/**/": "KEBAB_CASE" }],

      "boundaries/no-unknown": "error",
      "boundaries/no-unknown-files": "error",

      // Layer direction + no sibling slices.
      "boundaries/element-types": ["error", {
        default: "disallow",
        rules: [
          { from: "app",      allow: ["pages", "widgets", "features", "entities", "shared"] },
          { from: "pages",    allow: ["widgets", "features", "entities", "shared"] },
          { from: "widgets",  allow: ["features", "entities", "shared",
                                      ["widgets", { slice: "${from.slice}" }]] },
          { from: "features", allow: ["entities", "shared",
                                      ["features", { slice: "${from.slice}" }]] },
          { from: "entities", allow: ["shared",
                                      ["entities", { slice: "${from.slice}" }]] },
          { from: "shared",   allow: ["shared"] },
          // The one upward exception: shared/store/hooks.ts needs RootState/AppDispatch
          // from app/store. Type-only, so no runtime cycle (see redux-rtk-query.md).
          { from: [["shared", { segment: "store" }]], allow: ["app"], importKind: "type" },
        ],
      }],

      // Outsiders must go through index.ts. shared/* segments may expose per-component entries.
      "boundaries/entry-point": ["error", {
        default: "disallow",
        rules: [
          { target: ["pages", "widgets", "features", "entities"], allow: "index.(ts|tsx)" },
          { target: ["shared"], allow: "**" },
          { target: ["app"], allow: "**" },
        ],
      }],
    },
  },
];
```

Notes:
- `${from.slice}` lets a slice import its *own* files while forbidding siblings. Template syntax differs between plugin versions (`${from.slice}` vs `{{from.slice}}`); check the installed version's docs.
- `importKind: "type"` needs `@typescript-eslint/parser` and a plugin version that supports `importKind` in rules; check the docs for the installed version. If it isn't supported, put `useAppDispatch` / `useAppSelector` in `app/store/hooks.ts` instead and allow every layer to import that single file.
- To stop `createApi` from spreading, add `no-restricted-syntax` with selector `CallExpression[callee.name='createApi']` to every file except `src/shared/api/base-api.ts`.
- Subfeatures: if a feature has nested subfeatures, add an element type for `src/features/*/*` with captures `["slice", "sub"]` and allow only `{ slice: "${from.slice}", sub: "shared" }` across subfeatures.
- Intra-slice imports should be relative (`../hooks/use-cart`), never `@/features/cart/hooks/use-cart` — the alias form bypasses the entry-point rule's intent and makes moving slices harder. Optionally add `no-restricted-imports` patterns to forbid `@/features/*/*`.

## Renaming existing files to kebab-case

macOS and Windows file systems are case-insensitive, so a case-only rename (`Button.tsx` → `button.tsx`) can be silently ignored by git. Rename in two steps, or set `git config core.ignorecase false` first:

```bash
git mv src/shared/components/Button.tsx src/shared/components/button.tmp.tsx
git mv src/shared/components/button.tmp.tsx src/shared/components/button.tsx
```

Renames that also change more than case (`UserAvatar.tsx` → `user-avatar.tsx`) are safe in one step. Update imports with the IDE's rename/move refactor or a codemod, and keep renames in their own commit so review stays easy.

## Circular dependency check

Add one of these to CI to catch cycles the boundary rules can't see (e.g. inside a slice):

```bash
npx madge --circular --extensions ts,tsx src
```

or `import/no-cycle` from `eslint-plugin-import` (slower on big repos).
