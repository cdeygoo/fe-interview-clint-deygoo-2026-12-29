const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Compile the existing TypeScript sources in memory; no generated test files.
module.exports = function sourceLoader(overrides = {}, globals = {}) {
  const cache = new Map();
  function load(filename) {
    filename = path.resolve(filename);
    if (cache.has(filename)) return cache.get(filename).exports;
    const module = { exports: {} };
    cache.set(filename, module);
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    });
    const localRequire = (name) => {
      if (Object.hasOwn(overrides, name)) return overrides[name];
      if (!name.startsWith('.')) return require(name);
      const base = path.resolve(path.dirname(filename), name);
      return load([base, `${base}.ts`, `${base}.tsx`].find(fs.existsSync));
    };
    new Function('require', 'module', 'exports', ...Object.keys(globals), outputText)(
      localRequire, module, module.exports, ...Object.values(globals),
    );
    return module.exports;
  }
  return load;
};
