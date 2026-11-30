import * as path from 'node:path';
import { pluginNodePolyfill } from '@rsbuild/plugin-node-polyfill';
import { pluginSass } from '@rsbuild/plugin-sass';
import { defineConfig } from '@rspress/core';
import { pluginApiDocgen } from '@rspress/plugin-api-docgen';
import { pluginPreview } from '@rspress/plugin-preview';
import { pluginWorkspaceDev } from 'rsbuild-plugin-workspace-dev';

export default defineConfig({
  root: path.join(__dirname, 'docs'),
  base: '/file-view/',
  title: 'file-view',
  lang: 'zh',
  ssg: false,
  builderConfig: {
    resolve: {
      alias: {
        localforage: path.join(
          __dirname,
          'node_modules/localforage/src/localforage.js',
        ),
      },
    },
    plugins: [
      pluginSass(),
      pluginWorkspaceDev({
        startCurrent: true,
        workspaceFileDir: path.join(__dirname, '../..'),
        projects: { 'msg-parser-wasm': { skip: true }, 'word-pdf-lite': { skip: true } },
      }),
      pluginNodePolyfill(),
    ],
  },
  plugins: [
    pluginApiDocgen({
      entries: {
        PdfView: 'src/pdf-view/PdfView.tsx',
        WordView: 'src/word-view/WordView.tsx',
      },
      apiParseTool: 'react-docgen-typescript',
    }),
    pluginPreview(),
  ],
});
