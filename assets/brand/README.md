# Tonic — logo package

Every file is SVG. The wordmark is drawn as vector paths, not live text, so it
renders identically everywhere with no font dependency and no outlining step.

## The mark

A solid center dot with three broken concentric rings, gaps rotating
counter-clockwise. The tonic is the root note of a scale; the rings are its
overtones. Also reads as effervescence.

## Palette

    Aqua highlight   #9FEEFF
    Sky              #35B8F6
    Core blue        #1360D6
    Deep navy        #0A2A7E
    Keyline          #08205F
    Flat one-color   #0E2B72

App icon background gradient: #6D28D9 -> #2563EB -> #0E9AA7 (135 degrees).

## Contents

    01-mark/          mark alone: glossy, flat, reversed
    02-lockups/       mark + wordmark: glossy, flat, reversed, plus reflection
    03-app-icon/      1024px squircle
    04-tray/          22px and 16px system tray, white / black / currentColor

## Files the app uses

These are drawn from the package. After a change to an SVG, draw them again.

| File | Drawn from | Size |
|---|---|---|
| `build/icon.png` (launcher) | `01-mark/tonic-mark-glossy.svg` | 512 x 512 |
| `assets/sidra-logo.png` (About window) | `01-mark/tonic-mark-glossy.svg` | 256 x 256 |
| `assets/tonic-lockup.png` (splash screen, README) | `02-lockups/tonic-lockup-glossy-reflection.svg` | 960 x 460 |
| `assets/icons/sidra-tray-dark.png` and `@2x` (dark desktops) | `04-tray/tonic-tray-22-white.svg` | 22 x 22, 44 x 44 |
| `assets/icons/sidra-tray-light.png` and `@2x` (light desktops) | `04-tray/tonic-tray-22-black.svg` | 22 x 22, 44 x 44 |

`just generate-tray-icon` draws the tray icons. For the others, use `rsvg-convert`:

    rsvg-convert -w 512 assets/brand/01-mark/tonic-mark-glossy.svg -o build/icon.png

## Which file when

Glossy above roughly 120px wide. Flat below 40px, and for print, embroidery,
and anything single-color. Reversed on dark backgrounds. The reflection lockup
is marketing only — it uses an SVG mask that Figma imports inconsistently.

`tonic-tray-22-symbolic.svg` uses currentColor for stroke and fill, so it
inherits from the host. Useful for Electron and web trays doing CSS theming.

## Clear space and minimum sizes

Every viewBox is drawn to the clear-space boundary — 20 units of padding, about
one ring gap — so files can butt against a container edge and the spacing is
already correct.

Mark: 22px minimum, using the tray file (two rings, not three). Below 22px the
three-ring version turns to gray mush.
Full lockup: 120px wide minimum.

## Tray icon construction

The 22px files are pixel-snapped, not scaled down from the display mark:
2px strokes, 2px gaps, 4px center dot, 1px inset on all four sides. Opacity
tiers are removed — at tray size they render as dirty gray. The 22px version
drops to two rings and moves the gaps to opposite corners for balanced mass.
The 16px version drops to one ring.

For true 1-bit reproduction (laser, screenprint), set the 55% and 78% ring
opacities in the flat files to 100%.

## Alternate tray glyph

`tonic-note-tray-22-white.svg` is a beamed eighth-note tray icon, built in the
same geometric monoline language: circular noteheads, round-capped stems,
upright rather than italic. Same pixel discipline — 6px noteheads, 2px stems,
3px beam.

Beamed eighth notes are standard notation and are not ownable, but they are
also the central element of the Apple Music icon. At 22px in a tray the risk is
low and the construction differs, but if Tonic ships into the same category,
have counsel look at it. The rings mark carries no such question.

Black and currentColor versions are a single hex swap in the file.
