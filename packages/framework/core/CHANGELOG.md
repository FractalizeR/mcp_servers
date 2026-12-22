# Changelog

## [6.0.0](https://github.com/FractalizeR/mcp_servers/compare/v5.1.0...mcp-core-v6.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **runtime:** All packages and MCPB hosts require Node.js 26 or newer.
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB

### Features

* **runtime:** require Node.js 26 and streamline MCP server startup ([#415](https://github.com/FractalizeR/mcp_servers/issues/415)) ([49d8547](https://github.com/FractalizeR/mcp_servers/commit/49d85472f7498d545b223789c0174318018f2edb))
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB ([4e5af5d](https://github.com/FractalizeR/mcp_servers/commit/4e5af5dc9fca2c113d0cecd930dff00324ad85bf))


### Bug Fixes

* **core:** собирать реестр атомарно и проверять классы до привязки ([47fcf17](https://github.com/FractalizeR/mcp_servers/commit/47fcf17307e5be96e64765350e0376958b61d88c))
* **schema:** разделить Zod MCPB и совместимую ветку 4.4 ([b0b5c9d](https://github.com/FractalizeR/mcp_servers/commit/b0b5c9d1711a410fa2355a1a6276ed79f4350ada))


### Refactoring

* **core:** вынести запуск stdio-сервера в общую функцию ([fbd8790](https://github.com/FractalizeR/mcp_servers/commit/fbd87906a480a8c504ccccf34a00c085d5bb85f6))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @fractalizer/mcp-infrastructure bumped from ^5.1.0 to ^6.0.0
