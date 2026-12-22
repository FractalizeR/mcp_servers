# Changelog

## [6.0.0](https://github.com/FractalizeR/mcp_servers/compare/v5.1.0...mcp-server-yandex-tracker-v6.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **runtime:** All packages and MCPB hosts require Node.js 26 or newer.
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB

### Features

* **runtime:** require Node.js 26 and streamline MCP server startup ([#415](https://github.com/FractalizeR/mcp_servers/issues/415)) ([49d8547](https://github.com/FractalizeR/mcp_servers/commit/49d85472f7498d545b223789c0174318018f2edb))
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB ([4e5af5d](https://github.com/FractalizeR/mcp_servers/commit/4e5af5dc9fca2c113d0cecd930dff00324ad85bf))


### Bug Fixes

* **schema:** разделить Zod MCPB и совместимую ветку 4.4 ([b0b5c9d](https://github.com/FractalizeR/mcp_servers/commit/b0b5c9d1711a410fa2355a1a6276ed79f4350ada))
* **tracker:** разрешать запись после согласования MCP Apps ([ba16104](https://github.com/FractalizeR/mcp_servers/commit/ba1610457b7aedf996be7bd6a40249bf216aaed9))


### Refactoring

* **scripts:** использовать встроенный glob Node.js ([ac92aec](https://github.com/FractalizeR/mcp_servers/commit/ac92aec0c59f7c435cafee76a5efb1af24da1ed3))
* **servers:** объединить запуск и регистрацию Tracker и Wiki ([ea2e0a1](https://github.com/FractalizeR/mcp_servers/commit/ea2e0a1630a32f7617c31c9037bd9940e3e86ab0))
* **tracker:** убрать лишние внутренние реэкспорты ([94421a4](https://github.com/FractalizeR/mcp_servers/commit/94421a4e019121b383b397224ffd6633aeb90143))
* **tracker:** убрать неиспользуемые внутренние экспорты ([0ff4722](https://github.com/FractalizeR/mcp_servers/commit/0ff47226aab7e0e5ff9a3a21a07c86bbbcaab367))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @fractalizer/mcp-cli bumped from ^5.1.0 to ^6.0.0
    * @fractalizer/mcp-core bumped from ^5.1.0 to ^6.0.0
    * @fractalizer/mcp-infrastructure bumped from ^5.1.0 to ^6.0.0
