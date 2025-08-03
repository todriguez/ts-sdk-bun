#!/usr/bin/env bun
// Bun build script to replace webpack

await Bun.build({
  entrypoints: ['./dist/esm/mod.js'],
  outdir: './dist/umd',
  format: 'esm',
  minify: true,
  sourcemap: 'external',
  naming: {
    entry: 'bundle.js',
  },
  target: 'browser',
  // Create a UMD-like wrapper
  plugins: [{
    name: 'umd-wrapper',
    setup(build) {
      build.onLoad({ filter: /\.js$/ }, async (args) => {
        const text = await Bun.file(args.path).text();
        
        // Wrap in UMD pattern
        const wrapped = `
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    // AMD
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    // CommonJS
    module.exports = factory();
  } else {
    // Browser global
    root.bsv = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  ${text}
  return mod;
}));`;
        
        return {
          contents: wrapped,
          loader: 'js',
        };
      });
    },
  }],
});

console.log('✅ Bundle built successfully');