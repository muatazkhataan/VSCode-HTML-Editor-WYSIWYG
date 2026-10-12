const esbuild = require('esbuild');

const watch = process.argv.includes('--watch');

const builds = [
    {
        entryPoints: ['src/extension.ts'],
        bundle: true,
        platform: 'node',
        outfile: 'dist/extension.js',
        external: ['vscode'],
        format: 'cjs',
        sourcemap: true
    },
    {
        entryPoints: ['media/src/index.js'],
        bundle: true,
        outfile: 'media/dist/webview.js',
        format: 'iife',
        sourcemap: true
    }
];

async function run() {
    if (watch) {
        const contexts = await Promise.all(builds.map((options) => esbuild.context(options)));
        await Promise.all(contexts.map((context) => context.watch()));
        console.log('Watching extension and webview bundles...');
        return;
    }

    await Promise.all(builds.map((options) => esbuild.build(options)));
    console.log('Built dist/extension.js and media/dist/webview.js');
}

run().catch((error) => {
    console.error(error);
    process.exit(1);
});
