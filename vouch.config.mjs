import { defineConfig } from "@vouchjs/vouch";

export default defineConfig({
  packageManager: "pnpm",
  requirePinned: "warn",
  blockInstallScripts: true,
  cveAtInstall: "warn",
  cveAtInstallMinSeverity: "high",
  requireProvenance: "off"
});
