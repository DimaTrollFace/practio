// Files imported with the ?raw suffix arrive as their text content.
// Webpack (asset/source rule) and Vitest both support it.
declare module '*?raw' {
  const content: string;
  export default content;
}
