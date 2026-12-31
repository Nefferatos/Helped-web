const es=require('../frontend/node_modules/esbuild');
es.buildSync({entryPoints:['frontend/src/lib/contractPack.ts'],format:'cjs',platform:'node',bundle:true,outfile:'tmp/pack-local.cjs',packages:'external'})
