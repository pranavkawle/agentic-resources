# agentic-resources

A small cross-agent plugin marketplace for Claude Code and GitHub Copilot.

## Marketplace catalogs

- `.agent/marketplace.json` is the repository's shared catalog.
- `.cloud/marketplace.json` and `.codex/marketplace.json` mirror that catalog.
- `.github/plugin/marketplace.json` is the GitHub Copilot marketplace entry point.
- `.claude-plugin/marketplace.json` is the Claude Code marketplace entry point.

All catalogs point to `plugins/sample-plugin` at version `1.0.0`.

## Included plugin

`plugins/sample-plugin` packages Matt Pocock's `grill-me` skill together with its `grilling` dependency. The dependency is included because `grill-me` delegates to the `grilling` skill. Both skills use the portable `skills/<name>/SKILL.md` layout.

- `plugin.json` at the plugin root uses the Agent Plugins 1.0 manifest for Copilot and compatible clients.
- `.claude-plugin/plugin.json` provides the Claude Code plugin manifest.
- `plugins/sample-plugin/LICENSE` and `ATTRIBUTION.md` preserve the upstream MIT license and attribution.

## Version synchronization

The root plugin manifest at `plugins/sample-plugin/plugin.json` is the version source of truth. The Husky `post-merge` hook checks each local marketplace catalog's plugin entry against its source plugin manifest and updates only mismatched plugin-entry `version` fields. The marketplace-level `metadata.version` remains independent.

Run `npm install` once in a clone to install Husky hooks. Run `npm test` to exercise the synchronizer. The `post-merge` hook runs after a **local Git merge/pull**; GitHub merging a pull request does not execute a developer's local Husky hook.

## Sources

- [Matt Pocock's skills repository](https://github.com/mattpocock/skills)
- [GitHub Copilot plugin marketplaces](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces)
- [Claude Code plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces)
