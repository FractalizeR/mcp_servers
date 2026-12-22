# Changelog

## [6.0.0](https://github.com/FractalizeR/mcp_servers/compare/v5.1.0...mcp-server-yandex-wiki-v6.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **runtime:** All packages and MCPB hosts require Node.js 26 or newer.
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB

### Features

* **runtime:** require Node.js 26 and streamline MCP server startup ([#415](https://github.com/FractalizeR/mcp_servers/issues/415)) ([49d8547](https://github.com/FractalizeR/mcp_servers/commit/49d85472f7498d545b223789c0174318018f2edb))
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB ([4e5af5d](https://github.com/FractalizeR/mcp_servers/commit/4e5af5dc9fca2c113d0cecd930dff00324ad85bf))


### Bug Fixes

* **schema:** разделить Zod MCPB и совместимую ветку 4.4 ([b0b5c9d](https://github.com/FractalizeR/mcp_servers/commit/b0b5c9d1711a410fa2355a1a6276ed79f4350ada))


### Refactoring

* **servers:** объединить запуск и регистрацию Tracker и Wiki ([ea2e0a1](https://github.com/FractalizeR/mcp_servers/commit/ea2e0a1630a32f7617c31c9037bd9940e3e86ab0))
* **wiki:** убрать лишние внутренние реэкспорты ([08860ad](https://github.com/FractalizeR/mcp_servers/commit/08860ad5fc89f746acf9a9e3a8f7d55f8105299c))
* **wiki:** убрать лишние экспорты и дублирование фильтрации ([7e8133b](https://github.com/FractalizeR/mcp_servers/commit/7e8133bd8702579064b1f2b0b83a04fd1e4f7d1f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @fractalizer/mcp-cli bumped from ^5.1.0 to ^6.0.0
    * @fractalizer/mcp-core bumped from ^5.1.0 to ^6.0.0
    * @fractalizer/mcp-infrastructure bumped from ^5.1.0 to ^6.0.0
