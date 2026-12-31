// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, rejects } from 'node:assert/strict';
import { test } from 'node:test';

import { tool } from '@langchain/core/tools';
import { ChatOpenAI } from '@langchain/openai';

import {
  forecastQuery,
  isForecastQuery,
  order,
  rightOrder,
  rightQuery,
  wrongOrder,
  wrongQuery,
} from './guards.mts';
import { fakeModel } from './model.mts';

test('LangChain: the input of a tool', async () => {
  // LangChain lets every call through if the schema of a tool is a Standard
  // Schema that is not from Zod. It does check a JSON Schema.
  const forecast = tool(
    async (query: unknown) => {
      if (!isForecastQuery(query)) throw new TypeError('Not a forecast query');
      return `Sun in ${query.city} for ${query.days} days`;
    },
    {
      name: 'forecast',
      description: 'The weather',
      schema: forecastQuery['~standard'].jsonSchema.input({
        target: 'draft-2020-12',
      }),
    }
  );
  deepStrictEqual(await forecast.invoke(rightQuery), 'Sun in Oslo for 3 days');
  await rejects(
    async () => forecast.invoke(wrongQuery),
    /did not match expected schema/
  );
});

test('LangChain: the answer of a model', async () => {
  const ask = (fetch: typeof globalThis.fetch) =>
    new ChatOpenAI({
      model: 'gpt-5',
      apiKey: 'none',
      maxRetries: 0,
      configuration: { fetch },
    })
      .withStructuredOutput(order)
      .invoke('Read this order.');

  const answer = await ask(fakeModel(rightOrder).fetch);
  const name: string = answer.customer;
  deepStrictEqual(name, 'Ada Lovelace');
  deepStrictEqual(answer, rightOrder);

  await rejects(ask(fakeModel(wrongOrder).fetch), /Expected value to/);
});
