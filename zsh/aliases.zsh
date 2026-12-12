# shellcheck shell=bash
# zsh/aliases.zsh

# macOS AI tool upgrades (Homebrew and mise).
alias aiup='brew upgrade claude-code@latest codex typewhisper/tap/typewhisper && mise upgrade npm:codeburn agy rtk && herdr-update'

# Reapply DCI-P3 on the Dell S3225QC after a reconnect.
function ddpm-reset() {
	local ddpm=/Applications/DDPM/DDPM
	local preset result failed=0

	if [[ ! -x "$ddpm" ]] || ! command -v jq >/dev/null; then
		echo "ddpm-reset requires Dell Display and Peripheral Manager and jq." >&2
		return 1
	fi

	for preset in STANDARD DCI-P3; do
		if ! result=$("$ddpm" /set -Display=ColorPreset -Model=S3225QC "-Value=$preset") ||
			! jq -e --arg preset "$preset" \
				'.Model == "S3225QC" and .Result == "PASS" and .Value == $preset' \
				>/dev/null <<<"$result"; then
			echo "DDPM could not confirm $preset on the S3225QC." >&2
			failed=1
		fi
	done

	((failed == 0)) || return 1
	echo "Reapplied DCI-P3 on the Dell S3225QC."
}
