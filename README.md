# Cosmere Visual Effects

A Foundry VTT module for the [Cosmere RPG](https://github.com/the-metalworks/cosmere-rpg) system: what a character's
powers look like, shown on their token.

> [!WARNING]
> **AI notice:** this module is written by an AI (Claude), under human direction.

**Status:** first milestone (the glow) finished, waiting for its first release.

## The glow

A halo surrounds the token of a character as long as they hold Investiture, and goes out when it reaches 0. It is
faint, and brighter while the character has the **Empowered** condition. It is only
drawn: it sheds no light, does not change what anyone can see, and nothing is written to actors, tokens or scenes.

![Four tokens on a light and a dark ground. The first holds Investiture: a faint halo. The third is Empowered too: a
brighter one](docs/img/halo-day.png)

It stays visible at night, when the scene itself is dark:

![The same tokens at night](docs/img/halo-night.png)

## Settings

All are world settings, set by the GM in *Configure Settings → Cosmere Visual Effects*. They apply at once, without
reloading.

| Setting | Default | Effect |
| --- | --- | --- |
| Glow on player characters | on | Player characters with Investiture above 0 glow. |
| Glow on adversaries | off | Adversaries with Investiture above 0 glow. |
| Glow intensity with Investiture | 10% | Opacity of the halo, from 0 to 100%. |
| Glow intensity when Empowered | 30% | Opacity of the halo while the actor has the Empowered condition. |

Adversaries often start with full Investiture: turning their glow on tells the players they have powers.

## Spoilers

With [Cosmere Veiled Paths](https://github.com/Duncan-Idaho/cosmere-veiled-paths), a player whose character does not
know about Stormlight yet sees no halo at all, on any token. The GM and the other players still see them. That module is
optional.

Visible signs for conditions may come later.

## Installation

There is no release yet. Once there is one, install the module in Foundry from this manifest URL:

```
https://github.com/Duncan-Idaho/cosmere-visual-effects/releases/latest/download/module.json
```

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
