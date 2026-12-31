# List available recipes
default:
    @just --list

# Install project dependencies
install:
    npm install

# Build TypeScript to dist/ (writes the Last.fm credentials too, as npx tsc fires no npm hook)
build:
    node scripts/inject-lastfm-credentials.cjs
    npx tsc

# Run the app (builds first)
run: build
    npx electron .

# Run with debug logging to file
run-debug: build
    ELECTRON_LOG_LEVEL=debug npx electron .

# Run with DevTools open (builds first)
run-devtools: build
    SIDRA_DEVTOOLS=1 npx electron .

# Run with debug logging and DevTools (builds first)
run-inspect: build
    ELECTRON_LOG_LEVEL=debug SIDRA_DEVTOOLS=1 npx electron .

# Run without building (use after initial build for faster iteration)
run-fast:
    npx electron .

# Run with CDP exposed for Playwright attach (builds first)
run-cdp PORT="9222": build
    npx electron . --remote-debugging-port={{PORT}} --remote-debugging-address=127.0.0.1

# Run with CDP, debug logging, and DevTools (builds first)
run-cdp-inspect PORT="9222": build
    ELECTRON_LOG_LEVEL=debug SIDRA_DEVTOOLS=1 npx electron . --remote-debugging-port={{PORT}} --remote-debugging-address=127.0.0.1

# Run with CDP without building (use after initial build for faster iteration)
run-cdp-fast PORT="9222":
    npx electron . --remote-debugging-port={{PORT}} --remote-debugging-address=127.0.0.1

# Watch TypeScript for changes and rebuild
watch:
    npx tsc --watch

# Run linters
lint:
    @actionlint
    npx tsc --noEmit
    npx tsc -p tsconfig.test.json --noEmit

# Run tests
test:
    npm test

# The audit gate covers registry dependencies that ship. A package that ships
# from devDependencies, as electron does, falls outside it.
# Validate electron-builder configuration
validate:
    @ELECTRON_SKIP_BINARY_DOWNLOAD=1 node scripts/validate-build-config.cjs
    npm audit --omit=dev

# Generate the tray icon PNGs from the logo package
generate-tray-icon:
    #!/usr/bin/env bash
    set -euo pipefail
    src="assets/brand/04-tray"
    out="assets/icons"
    # White on transparent, for dark panels
    rsvg-convert -w 22 -h 22 -o "$out/sidra-tray-dark.png" "$src/tonic-tray-22-white.svg"
    rsvg-convert -w 44 -h 44 -o "$out/sidra-tray-dark@2x.png" "$src/tonic-tray-22-white.svg"
    # Black on transparent, for light panels
    rsvg-convert -w 22 -h 22 -o "$out/sidra-tray-light.png" "$src/tonic-tray-22-black.svg"
    rsvg-convert -w 44 -h 44 -o "$out/sidra-tray-light@2x.png" "$src/tonic-tray-22-black.svg"
    optipng -strip all -o7 -quiet \
        "$out/sidra-tray-light.png" \
        "$out/sidra-tray-light@2x.png" \
        "$out/sidra-tray-dark.png" \
        "$out/sidra-tray-dark@2x.png"

# Generate tray menu icon PNGs from SVG sources
generate-menu-icons:
    #!/usr/bin/env bash
    set -euo pipefail
    src="assets/source/tray-menu"
    for svg in "$src"/*.svg; do
        name=$(basename "$svg" .svg)
        for variant in light dark; do
            dir="assets/icons/tray/menu/$variant"
            mkdir -p "$dir"
            if [ "$variant" = "dark" ]; then
                sed 's/<svg /<svg fill="#FFFFFF" /' "$svg" \
                    | rsvg-convert -w 18 -h 18 -o "$dir/$name.png"
                sed 's/<svg /<svg fill="#FFFFFF" /' "$svg" \
                    | rsvg-convert -w 36 -h 36 -o "$dir/$name@2x.png"
            else
                rsvg-convert -w 18 -h 18 -o "$dir/$name.png" "$svg"
                rsvg-convert -w 36 -h 36 -o "$dir/$name@2x.png" "$svg"
            fi
            optipng -strip all -o7 -quiet "$dir/$name.png" "$dir/$name@2x.png"
        done
    done

# Clean build artifacts
clean:
    rm -rf dist/

# The cache directory is lowercase because src/artwork.ts builds it from app.getName().toLowerCase()
# Clear all Tonic user data and caches, including the Apple Music login
clear:
    rm -rf ~/.config/Tonic
    rm -rf ~/.cache/tonic
    @echo "Tonic data cleared"

# Build a pacman package in release/
package: build
    #!/usr/bin/env bash
    set -euo pipefail

    base_version=$(node -p "require('./package.json').version")
    commit_count=$(git rev-list --count HEAD)
    short_hash=$(git rev-parse --short HEAD)
    dev_version="${base_version}-dev.${commit_count}.${short_hash}"

    trap 'npm version "$base_version" --no-git-tag-version --allow-same-version >/dev/null 2>&1' EXIT

    npm version "$dev_version" --no-git-tag-version --allow-same-version
    npx electron-builder --publish never --linux pacman

# Show log file location and tail recent entries
logs:
    @echo "Log file: ~/.config/Tonic/logs/main.log"
    @tail -50 ~/.config/Tonic/logs/main.log 2>/dev/null || echo "No log file yet. Run the app first."
