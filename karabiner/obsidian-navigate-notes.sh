#!/usr/bin/env bash
set -euo pipefail

case "${1:-}" in
previous) step=-1 ;;
next) step=1 ;;
*) exit 2 ;;
esac

obsidian_cli="/Applications/Obsidian.app/Contents/MacOS/obsidian-cli"
if [[ ! -x "$obsidian_cli" ]]; then
	exit 1
fi

navigation=$(
	/bin/cat <<'JS'
async (step) => {
	const workspace = app.workspace;
	const leaf = workspace.activeLeaf;
	const note = leaf?.view.file;
	const explorer = workspace.getLeavesOfType("file-explorer")[0]?.view;
	if (note?.extension !== "md" || !explorer?.getSortedFolderItems) return;

	function findNote(file) {
		if (!Array.isArray(file.children)) {
			return file.extension === "md" ? file : undefined;
		}

		const items = explorer.getSortedFolderItems(file);
		if (step < 0) items.reverse();
		for (const item of items) {
			const target = findNote(item.file);
			if (target) return target;
		}
	}

	for (let file = note; file.parent; file = file.parent) {
		const items = explorer.getSortedFolderItems(file.parent);
		const index = items.findIndex(item => item.file === file);
		if (index < 0) return;

		for (let i = index + step; i >= 0 && i < items.length; i += step) {
			const target = findNote(items[i].file);
			if (!target) continue;

			const destination = leaf.pinned ? workspace.getLeaf("tab") : leaf;
			await destination.openFile(target, { active: true });
			for (let folder = explorer.fileItems[target.path]?.parent; folder?.setCollapsed; folder = folder.parent) {
				await folder.setCollapsed(false, false);
			}
			explorer.revealActiveFile();
			return;
		}
	}
}
JS
)

exec "$obsidian_cli" eval "code=
window.dotfilesObsidianNavigation = Promise.resolve(window.dotfilesObsidianNavigation)
	.catch(() => {})
	.then(() => ($navigation)($step))"
