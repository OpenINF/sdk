// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, rejects } from 'node:assert/strict';
import { test } from 'node:test';

import {
  Agent,
  OpenAIProvider,
  RunContext,
  Runner,
  tool,
} from '@openai/agents';
import OpenAI from 'openai';

import {
  forecastQuery,
  order,
  rightOrder,
  rightQuery,
  wrongOrder,
  wrongQuery,
} from './guards.mts';
import { assertStrict, fakeModel } from './model.mts';

test('OpenAI Agents SDK: the input of a tool', async () => {
  const ran: unknown[] = [];
  const forecast = tool({
    name: 'forecast',
    description: 'The weather',
    parameters: forecastQuery,
    execute: async (query) => {
      ran.push(query);
      return `Sun in ${query.city} for ${query.days} days`;
    },
  });
  assertStrict(forecast.parameters);
  // Strict mode has the model send `null` for what it leaves out.
  for (const query of [wrongQuery, rightQuery]) {
    await forecast.invoke(
      new RunContext(),
      JSON.stringify({ ...query, units: null })
    );
  }
  deepStrictEqual(ran, [rightQuery]);
});

test('OpenAI Agents SDK: the answer of a model', async () => {
  const agent = new Agent({
    name: 'Reader',
    model: 'gpt-5',
    outputType: order,
  });
  const ask = (fetch: typeof globalThis.fetch) =>
    new Runner({
      modelProvider: new OpenAIProvider({
        openAIClient: new OpenAI({ apiKey: 'none', fetch }),
      }),
      tracingDisabled: true,
    }).run(agent, 'Read this order.');

  const { fetch, requests } = fakeModel(rightOrder);
  const { finalOutput } = await ask(fetch);
  const name: string | undefined = finalOutput?.customer;
  deepStrictEqual(name, 'Ada Lovelace');
  deepStrictEqual(finalOutput, rightOrder);
  assertStrict(requests[0]?.['text'].format.schema);

  await rejects(ask(fakeModel(wrongOrder).fetch), /expected schema/);
});
