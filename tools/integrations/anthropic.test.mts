// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, rejects, throws } from 'node:assert/strict';
import { test } from 'node:test';

import Anthropic from '@anthropic-ai/sdk';
import {
  betaStandardSchemaOutputFormat,
  betaStandardSchemaTool,
} from '@anthropic-ai/sdk/helpers/beta/standard-schema';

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

const ask = (fetch: typeof globalThis.fetch) =>
  new Anthropic({ apiKey: 'none', fetch }).beta.messages.parse({
    model: 'claude-opus-5-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: 'Read this order.' }],
    output_config: { format: betaStandardSchemaOutputFormat(order) },
  });

test('Anthropic: the input of a tool', async () => {
  const made = betaStandardSchemaTool({
    name: 'forecast',
    description: 'The weather',
    inputSchema: forecastQuery,
    run: ({ city, days }) => `Sun in ${city} for ${days} days`,
  });
  deepStrictEqual(
    await made.run(made.parse(rightQuery)),
    'Sun in Oslo for 3 days'
  );
  throws(() => made.parse(wrongQuery), queryError);
});

test('Anthropic: the answer of a model', async () => {
  const { fetch, requests } = fakeModel(rightOrder);
  const { parsed_output } = await ask(fetch);
  const name: string | undefined = parsed_output?.customer;
  deepStrictEqual(name, 'Ada Lovelace');
  deepStrictEqual(parsed_output, rightOrder);
  assertStrict(requests[0]?.['output_config'].format.schema);

  await rejects(ask(fakeModel(wrongOrder).fetch), /items: Expected value to/);
});
