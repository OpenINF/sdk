// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, rejects, throws } from 'node:assert/strict';
import { test } from 'node:test';

import OpenAI from 'openai';
import {
  standardResponsesFunction,
  standardTextFormat,
} from 'openai/helpers/standard-schema';

import { order, rightOrder, wrongOrder } from './guards.mts';
import { assertStrict, fakeModel } from './model.mts';

const ask = (fetch: typeof globalThis.fetch) =>
  new OpenAI({ apiKey: 'none', fetch }).responses.parse({
    model: 'gpt-5',
    input: 'Read this order.',
    text: { format: standardTextFormat(order, 'order') },
  });

test('OpenAI: the input of a tool', () => {
  const made = standardResponsesFunction({
    name: 'place_order',
    parameters: order,
    function: ({ customer }) => customer,
  });
  assertStrict(made.parameters);
  deepStrictEqual(made.$parseRaw(JSON.stringify(rightOrder)), rightOrder);
  throws(
    () => made.$parseRaw(JSON.stringify(wrongOrder)),
    /items: Expected value to/
  );
});

test('OpenAI: the answer of a model', async () => {
  const { fetch, requests } = fakeModel(rightOrder);
  const { output_parsed } = await ask(fetch);
  const name: string | undefined = output_parsed?.customer;
  deepStrictEqual(name, 'Ada Lovelace');
  deepStrictEqual(output_parsed, rightOrder);
  assertStrict(requests[0]?.['text'].format.schema);

  await rejects(ask(fakeModel(wrongOrder).fetch), /items: Expected value to/);
});
