# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- First version of the HDL Buspro integration, local over UDP through an HDL IP gateway.
- Dimmers, relays and temperature sensors, declared in the configuration, with Gladys control and periodic reads.
- Scene trigger "Light or switch changed", scene actions "Recall an HDL scene" and "Set a light level", dashboard widget "HDL bus".
- Descriptions and texts in English, French, German and Spanish.

### Removed

- The demonstration devices, weather provider and example scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-hdl-buspro/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-hdl-buspro/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-hdl-buspro/releases/tag/v1.1.0
