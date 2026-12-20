# agentic-resources

A small cross-agent plugin marketplace for Claude Code and GitHub Copilot.

## Marketplace catalogs

- `.agent/marketplace.json` is the repository's shared catalog.
- `.github/plugin/marketplace.json` is the GitHub Copilot marketplace entry point.
- `.claude-plugin/marketplace.json` is the Claude Code marketplace entry point.

All three catalogs point to `plugins/sample-plugin` at version `1.0.0`.

## Included plugin

`plugins/sample-plugin` packages Matt Pocock's `grill-me` skill together with its `grilling` dependency. The dependency is included because `grill-me` delegates to the `grilling` skill. Both skills are under the portable `skills/<name>/SKILL.md` layout.

- `plugin.json` at the plugin root uses the Agent Plugins 1.0 manifest for Copilot and compatible clients.
- `.claude-plugin/plugin.json` provides the Claude Code plugin manifest.
- `plugins/sample-plugin/LICENSE` and `ATTRIBUTION.md` preserve the upstream MIT license and attribution.

The plugin version is `1.0.0` in both plugin manifests and each marketplace catalog entry.

## Sources

- [Matt Pocock's skills repository](https://github.com/mattpocock/skills)
- [GitHub Copilot plugin marketplaces](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces)
- [Claude Code plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces)
