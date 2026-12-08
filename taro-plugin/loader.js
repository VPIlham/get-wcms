// Disisipkan ke entry app oleh miniapp-wcms-kit/taro-plugin.
module.exports = function wcmsDebugLoader(source) {
  return `import { setWcmsDebug as __wcmsSetDebug } from "miniapp-wcms-kit/debug";\n__wcmsSetDebug(true);\n` + source;
};
