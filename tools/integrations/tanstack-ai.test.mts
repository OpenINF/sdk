// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, match, rejects } from 'node:assert/strict';
import { test } from 'node:test';

import { chat, toolDefinition } from '@tanstack/ai';
import { createOpenaiChat } from '@tanstack/ai-openai';

import {
  forecastQuery,
  order,
  queryError,
  rightOrder,
  rightQuery,
  wrongOrder,
  wrongQuery,
} from './guards.mts';
import { assertStrict, fakeModel } from './model.mts';

test('TanStack AI: the input of a tool', async () => {
  const ran: unknown[] = [];
  const forecast = toolDefinition({
    name: 'forecast',
    description: 'The weather',
    inputSchema: forecastQuery,
  }).server(async (query) => {
    ran.push(query);
    return `Sun in ${query.city} for ${query.days} days`;
  });
  const { fetch, requests } = fakeModel('done', [
    ['forecast', wrongQuery],
    ['forecast', rightQuery],
  ]);
  const answer = await chat({
    adapter: createOpenaiChat('gpt-5', 'none', { fetch }),
    messages: [{ role: 'user', content: 'How is the weather in Oslo?' }],
    tools: [forecast],
    threadId: 'thread',
    stream: false,
  });
  match(JSON.stringify(answer), /done/);
  deepStrictEqual(ran, [rightQuery]);
  match(JSON.stringify(requests[1]?.['input']), queryError);
});

test('TanStack AI: the answer of a model', async () => {
  const ask = (fetch: typeof globalThis.fetch) =>
    chat({
      adapter: createOpenaiChat('gpt-5', 'none', { fetch }),
      messages: [{ role: 'user', content: 'Read this order.' }],
      outputSchema: order,
      threadId: 'thread',
    });

  const { fetch, requests } = fakeModel(rightOrder);
  const answer = await ask(fetch);
  const name: string = answer.customer;
  deepStrictEqual(name, 'Ada Lovelace');
  deepStrictEqual(answer, rightOrder);
  assertStrict(requests.at(-1)?.['text'].format.schema);

  await rejects(
    async () => ask(fakeModel(wrongOrder).fetch),
    /Expected value to/
  );
});
