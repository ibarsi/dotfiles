#!/usr/bin/env bash
set -euo pipefail

version=v0.16.7
case "$(uname -m)" in
x86_64)
	arch=x64
	checksum=393d17fdaaab2f257fb865f3f3d33e8223772af503a69567903039da131e25b2
	;;
aarch64)
	arch=arm64
	checksum=25270775e7af08cbee2f1024fdfa85f6520a04a3ecd55754eae6439a39cfc0ae
	;;
*)
	echo 'terminal-browser: unsupported Linux architecture' >&2
	exit 1
	;;
esac

bin="$HOME/.local/bin/terminal-browser"
root="$HOME/.local/share/herdr-terminal-browser"
release="$root/$version"
if [[ -e $bin || -L $bin ]]; then
	if [[ $(readlink "$bin" || true) != "$root/"* ]]; then
		echo "terminal-browser: keep the existing installation at $bin"
		exit 0
	fi
elif command -v terminal-browser >/dev/null 2>&1; then
	echo "terminal-browser: use $(command -v terminal-browser)"
	exit 0
fi

mkdir -p "$root" "${bin%/*}"
if [[ ! -x $release/bin/terminal-browser ]]; then
	stage=$(mktemp -d "$root/.install.XXXXXX")
	trap 'rm -rf -- "$stage"' EXIT
	archive="$stage/release.tar.gz"
	curl --fail --silent --show-error --location --retry 3 \
		"https://github.com/zenbu-labs/terminal-browser/releases/download/$version/terminal-browser-linux-$arch.tar.gz" \
		--output "$archive"
	printf '%s  %s\n' "$checksum" "$archive" | sha256sum --check --status
	tar -xzf "$archive" -C "$stage"
	mv -T -- "$stage/terminal-browser" "$release"
fi
ln -sfn "$release/bin/terminal-browser" "$bin"
"$bin" --version
