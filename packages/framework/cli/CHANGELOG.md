# Changelog

## [6.1.0](https://github.com/FractalizeR/mcp_servers/compare/v6.0.0...mcp-cli-v6.1.0) (2026-12-22)


### Features

* **core:** унифицировать инструменты и проверять архивы перед выпуском ([#417](https://github.com/FractalizeR/mcp_servers/issues/417)) ([6a47d85](https://github.com/FractalizeR/mcp_servers/commit/6a47d85bdb151194af0657086ee92e1b47474009))


### Bug Fixes

* **architecture:** блокировать циклы и неразрешённые импорты ([b5a9ede](https://github.com/FractalizeR/mcp_servers/commit/b5a9ede0c000b07c19e13ed5a500a846e597ced0))
* **validation:** проверять дубли, покрытие и типы Promise в CI ([377b3ba](https://github.com/FractalizeR/mcp_servers/commit/377b3ba890eef119760f98d112f71694cd42a4d7))


### Refactoring

* **cli:** объединить регистрацию команд и поиск бандла ([a02ff72](https://github.com/FractalizeR/mcp_servers/commit/a02ff72cf6aad6673f1276c30a6ea135c50f6e8c))

## [6.0.0](https://github.com/FractalizeR/mcp_servers/compare/v5.1.0...mcp-cli-v6.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **runtime:** All packages and MCPB hosts require Node.js 26 or newer.
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB

### Features

* **runtime:** require Node.js 26 and streamline MCP server startup ([#415](https://github.com/FractalizeR/mcp_servers/issues/415)) ([49d8547](https://github.com/FractalizeR/mcp_servers/commit/49d85472f7498d545b223789c0174318018f2edb))
* **runtime:** требовать Node.js 26 для всех пакетов и MCPB ([4e5af5d](https://github.com/FractalizeR/mcp_servers/commit/4e5af5dc9fca2c113d0cecd930dff00324ad85bf))
