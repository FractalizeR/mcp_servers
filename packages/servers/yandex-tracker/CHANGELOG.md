# Changelog

## [6.1.0](https://github.com/FractalizeR/mcp_servers/compare/v6.0.0...mcp-server-yandex-tracker-v6.1.0) (2026-12-22)


### Features

* **core:** валидировать вход инструмента по схеме его определения ([c240f11](https://github.com/FractalizeR/mcp_servers/commit/c240f11df0985a3f765b781f37fbcb125067abcf))
* **core:** унифицировать инструменты и проверять архивы перед выпуском ([#417](https://github.com/FractalizeR/mcp_servers/issues/417)) ([6a47d85](https://github.com/FractalizeR/mcp_servers/commit/6a47d85bdb151194af0657086ee92e1b47474009))


### Bug Fixes

* **architecture:** блокировать циклы и неразрешённые импорты ([b5a9ede](https://github.com/FractalizeR/mcp_servers/commit/b5a9ede0c000b07c19e13ed5a500a846e597ced0))
* **core:** исключить коллизии инструментов и двойные экземпляры операций ([35b3bb0](https://github.com/FractalizeR/mcp_servers/commit/35b3bb08ff80a6537f971e0099bb842282355e0f))
* **core:** сверять файлы операций с регистрацией обоих серверов ([cc67ee3](https://github.com/FractalizeR/mcp_servers/commit/cc67ee3973ff586f05f4f2175b636e481b04f86c))
* **packages:** восстановить библиотечные импорты npm и типы ([b3647a9](https://github.com/FractalizeR/mcp_servers/commit/b3647a99e118e9072e1c13545a33b4ca970a2407))
* **validation:** проверять дубли, покрытие и типы Promise в CI ([377b3ba](https://github.com/FractalizeR/mcp_servers/commit/377b3ba890eef119760f98d112f71694cd42a4d7))


### Refactoring

* **cli:** объединить регистрацию команд и поиск бандла ([a02ff72](https://github.com/FractalizeR/mcp_servers/commit/a02ff72cf6aad6673f1276c30a6ea135c50f6e8c))
* **config:** объединить разбор фильтров, лимитов и путей логов ([1c65ea4](https://github.com/FractalizeR/mcp_servers/commit/1c65ea46df25c0ceb37b7d73ffd58555af7d98fc))
* **tracker:** вызывать операции очередей из фасада напрямую ([25d1845](https://github.com/FractalizeR/mcp_servers/commit/25d1845b468730c967598e18eb0a340ec36e7575))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @fractalizer/mcp-cli bumped from ^6.0.0 to ^6.1.0
    * @fractalizer/mcp-core bumped from ^6.0.0 to ^6.1.0
    * @fractalizer/mcp-infrastructure bumped from ^6.0.0 to ^6.1.0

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
