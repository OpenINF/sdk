// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, match, rejects } from 'node:assert/strict';
import { test } from 'node:test';

import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText, Output, stepCountIs, tool } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

import {
  forecastQueries,
  order,
  queryError,
  rightOrder,
  rightQuery,
  wrongOrder,
  wrongQuery,
} from './guards.mts';
import { assertStrict, fakeModel } from './model.mts';

for (const [name, inputSchema] of Object.entries(forecastQueries)) {
  test(`Vercel AI SDK: the input of a tool, with ${name}`, async () => {
    const inputs = [wrongQuery, rightQuery];
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        const input = inputs.shift();
        return {
          content: input
            ? [
                {
                  type: 'tool-call',
                  toolCallId: `call${inputs.length}`,
                  toolName: 'forecast',
                  input: JSON.stringify(input),
                },
              ]
            : [{ type: 'text', text: 'done' }],
          finishReason: {
            unified: input ? 'tool-calls' : 'stop',
            raw: undefined,
          },
          usage: {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
          },
          warnings: [],
        };
      },
    });
    const ran: unknown[] = [];
    await generateText({
      model,
      prompt: 'How is the weather in Oslo?',
      stopWhen: stepCountIs(3),
      tools: {
        forecast: tool({
          description: 'The weather',
          inputSchema,
          execute: async (query) => {
            ran.push(query);
            return `Sun in ${query.city} for ${query.days} days`;
          },
        }),
      },
    });
    deepStrictEqual(ran, [rightQuery]);
    match(JSON.stringify(model.doGenerateCalls[1]?.prompt.at(-1)), queryError);
  });
}

for (const [name, provider, schemaIn] of [
  [
    'OpenAI',
    (fetch: typeof globalThis.fetch) =>
      createOpenAI({ apiKey: 'none', fetch })('gpt-5'),
    (body: Record<string, any>) => body['text'].format.schema,
  ],
  [
    'Anthropic',
    (fetch: typeof globalThis.fetch) =>
      createAnthropic({ apiKey: 'none', fetch })('claude-opus-5-6'),
    (body: Record<string, any>) => body['output_config'].format.schema,
  ],
] as const) {
  const ask = (fetch: typeof globalThis.fetch) =>
    generateText({
      model: provider(fetch),
      prompt: 'Read this order.',
      output: Output.object({ schema: order }),
      maxRetries: 0,
    });

  test(`Vercel AI SDK: the answer of a model, ${name}`, async () => {
    const { fetch, requests } = fakeModel(rightOrder);
    const { output } = await ask(fetch);
    deepStrictEqual(output, rightOrder);
    const firstName: string | undefined = output.items[0]?.name;
    deepStrictEqual(firstName, 'pencil');
    assertStrict(schemaIn(requests[0]!));

    await rejects(ask(fakeModel(wrongOrder).fetch), /did not match schema/);
  });
}
