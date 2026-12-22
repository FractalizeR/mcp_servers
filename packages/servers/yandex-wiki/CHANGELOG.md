# Changelog

## [6.1.0](https://github.com/FractalizeR/mcp_servers/compare/v6.0.0...mcp-server-yandex-wiki-v6.1.0) (2026-12-22)


### Features

* **core:** валидировать вход инструмента по схеме его определения ([c240f11](https://github.com/FractalizeR/mcp_servers/commit/c240f11df0985a3f765b781f37fbcb125067abcf))
* **core:** унифицировать инструменты и проверять архивы перед выпуском ([#417](https://github.com/FractalizeR/mcp_servers/issues/417)) ([6a47d85](https://github.com/FractalizeR/mcp_servers/commit/6a47d85bdb151194af0657086ee92e1b47474009))


### Bug Fixes

* **core:** исключить коллизии инструментов и двойные экземпляры операций ([35b3bb0](https://github.com/FractalizeR/mcp_servers/commit/35b3bb08ff80a6537f971e0099bb842282355e0f))
* **core:** сверять файлы операций с регистрацией обоих серверов ([cc67ee3](https://github.com/FractalizeR/mcp_servers/commit/cc67ee3973ff586f05f4f2175b636e481b04f86c))
* **packages:** восстановить библиотечные импорты npm и типы ([b3647a9](https://github.com/FractalizeR/mcp_servers/commit/b3647a99e118e9072e1c13545a33b4ca970a2407))
* **validation:** проверять дубли, покрытие и типы Promise в CI ([377b3ba](https://github.com/FractalizeR/mcp_servers/commit/377b3ba890eef119760f98d112f71694cd42a4d7))


### Refactoring

* **cli:** объединить регистрацию команд и поиск бандла ([a02ff72](https://github.com/FractalizeR/mcp_servers/commit/a02ff72cf6aad6673f1276c30a6ea135c50f6e8c))
* **config:** объединить разбор фильтров, лимитов и путей логов ([1c65ea4](https://github.com/FractalizeR/mcp_servers/commit/1c65ea46df25c0ceb37b7d73ffd58555af7d98fc))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @fractalizer/mcp-cli bumped from ^6.0.0 to ^6.1.0
    * @fractalizer/mcp-core bumped from ^6.0.0 to ^6.1.0
    * @fractalizer/mcp-infrastructure bumped from ^6.0.0 to ^6.1.0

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
