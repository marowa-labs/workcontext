import cliPackage from "../../cli/package.json";

/**
 * Published `@marowa-labs/workcontext` version.
 * Read from `cli/package.json` so the website cannot drift from the CLI release.
 */
export const publishedCliVersion = cliPackage.version;
