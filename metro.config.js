// Metro ne surveille pas .claude/ : les copies du projet laissées par les sessions (worktrees)
// y contiennent des centaines de milliers de fichiers et font échouer le démarrage.
// Exception : le projet lui-même quand il tourne depuis l'une de ces copies.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const ici = __dirname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = [new RegExp(`^(?!${ici}).*[\\\\/]\\.claude[\\\\/].*`)];

module.exports = config;
