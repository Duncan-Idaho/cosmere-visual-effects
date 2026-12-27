# Cosmere Visual Effects

A Foundry VTT module for the [Cosmere RPG](https://github.com/the-metalworks/cosmere-rpg) system: what a character's
powers look like, shown on their token.

> [!WARNING]
> **AI notice:** this module is written by an AI (Claude), under human direction.

**Status:** in development, nothing to install yet.

## What it will do

- **Glow:** a halo surrounds the token of a character as long as they hold Investiture, and goes out when it reaches 0.
  It is only drawn: it sheds no light and does not change what anyone can see.
- **Two world settings:** one for player characters, one for adversaries.
- **Spoilers:** with [Cosmere Veiled Paths](https://github.com/Duncan-Idaho/cosmere-veiled-paths), a player whose
  character does not know about Stormlight yet sees no halo at all.

Visible signs for conditions may come later.

## About this module

A personal module, shared publicly in case it helps someone else. It is written with AI assistance and developed
separately: it is not affiliated with The Metalworks or with any community module, and it does not aim to replace any of
them. No contributions or requests are sent to those projects.

## Requirements

Foundry VTT 13 or 14 and the `cosmere-rpg` system 3.0.0 or later. No other module is needed.

## Development

```
npm ci
npm run build      # the module, in dist/
npm run typecheck
npm run lint
npm test
```
