import { assert } from './scenario-runner.js';
import { modernMeta, type ServerHarness } from './wire-session.js';

interface Catalog {
  uri: string;
  template: string;
  marker: string;
  prompt: string;
  args: Record<string, string>;
}

/** После открытия сессии проверяем доступность ресурса независимо от его присутствия в list. */
export async function assertCatalog(
  h: ServerHarness,
  modern: boolean,
  expected: Catalog
): Promise<void> {
  const meta = modern ? { _meta: modernMeta() } : {};
  let id = 2;
  let page = await h.request(id++, 'resources/list', meta);
  for (;;) {
    assert(Array.isArray(page.result?.resources), 'resources/list: отсутствует список');
    const cursor: unknown = page.result.nextCursor;
    if (cursor === undefined) break;
    assert(
      typeof cursor === 'string' && cursor.length > 0 && id < 20,
      'Некорректная пагинация ресурсов'
    );
    page = await h.request(id++, 'resources/list', { ...meta, cursor });
  }
  const templates = await h.request(id++, 'resources/templates/list', meta);
  assert(
    templates.result?.resourceTemplates?.some(
      (t: { uriTemplate: string }) => t.uriTemplate === expected.template
    ),
    'Отсутствует шаблон ресурса'
  );
  const read = await h.request(id++, 'resources/read', { ...meta, uri: expected.uri });
  const entry = read.result?.contents?.[0];
  assert(
    entry?.uri === expected.uri && entry.text?.includes(expected.marker),
    'Нет текста ресурса'
  );
  const missing = await h.request(id++, 'resources/read', { ...meta, uri: 'unknown://missing' });
  assert(missing.error?.code === -32602, 'Изменился код неизвестного URI');
  const prompts = await h.request(id++, 'prompts/list', meta);
  assert(
    prompts.result?.prompts?.some((p: { name: string }) => p.name === expected.prompt),
    'Нет ожидаемого промпта'
  );
  const prompt = await h.request(id++, 'prompts/get', {
    ...meta,
    name: expected.prompt,
    arguments: expected.args,
  });
  const content = prompt.result?.messages?.[0]?.content;
  assert(content?.type === 'text' && content.text?.length > 0, 'Пустой промпт');
}
