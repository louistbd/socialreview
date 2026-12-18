// Metro ne surveille pas .claude/ : les copies du projet laissées par les sessions (worktrees)
// y contiennent des centaines de milliers de fichiers et font échouer le démarrage.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.blockList = [/[\\/]\.claude[\\/].*/];

module.exports = config;
