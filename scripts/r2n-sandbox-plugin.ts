import { build, type Plugin as EsbuildPlugin } from 'esbuild';
import { readFile } from 'node:fs/promises';
import type { Plugin } from 'vite';

/**
 * Bundles the exercise sandbox (React, and React Native for Web) into one script string.
 * The lesson page puts that string in a sandboxed iframe, so learner code never touches the page.
 */
const PREFIX = 'virtual:r2n-sandbox/';

/**
 * On a phone `paddingTop` always beats `padding`, whatever the order. React Native for Web lets the last one win
 * for inline styles, which would teach something false, so the short names go first here.
 */
const shortNamesFirst: EsbuildPlugin = {
  name: 'short-names-first',
  setup(pluginBuild) {
    pluginBuild.onLoad({ filter: /StyleSheet\/compiler\/createReactDOMStyle\.js$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const loop = 'for (const prop in style) {';
      if (source.split(loop).length !== 2) throw new Error('react-native-web changed: check the style order patch in r2n-sandbox-plugin.ts');
      const order = "const SHORT = ['margin', 'padding', 'inset'];\nconst inOrder = (style) => [...SHORT.filter((name) => name in style), ...Object.keys(style).filter((name) => !SHORT.includes(name))];\n";
      return { contents: order + source.replace(loop, 'for (const prop of inOrder(style)) {'), loader: 'js' };
    });
  },
};

export function r2nSandbox(): Plugin {
  const cache = new Map<string, Promise<string>>();
  const bundle = async (env: string) => {
    const result = await build({
      entryPoints: [`src/r2n/sandbox/${env}.ts`],
      bundle: true,
      write: false,
      minify: true,
      format: 'iife',
      target: 'es2022',
      alias: { 'react-native': 'react-native-web' },
      // The development build of React gives real warnings and `act`, which the checks use.
      define: { 'process.env.NODE_ENV': '"development"' },
      legalComments: 'none',
      plugins: [shortNamesFirst],
    });
    return result.outputFiles[0].text;
  };
  return {
    name: 'r2n-sandbox',
    resolveId: (id) => (id.startsWith(PREFIX) ? `\0${id}` : undefined),
    async load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return;
      const env = id.slice(PREFIX.length + 1);
      if (!cache.has(env)) cache.set(env, bundle(env));
      return `export default ${JSON.stringify(await cache.get(env))};`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.includes('/src/r2n/sandbox/')) return;
      cache.clear();
      for (const env of ['web', 'rn']) {
        const mod = server.moduleGraph.getModuleById(`\0${PREFIX}${env}`);
        if (mod) server.moduleGraph.invalidateModule(mod);
      }
      server.ws.send({ type: 'full-reload' });
    },
  };
}
