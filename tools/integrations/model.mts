// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual } from 'node:assert/strict';

type Json = Record<string, any>;

/**
 * Stands in for the API of a model: keeps what it is sent and gives an answer.
 * Before that, a streamed one can ask for some calls, each a name and an input.
 */
export function fakeModel(
  answer: unknown,
  calls: readonly (readonly [string, object])[] = []
) {
  const left = [...calls];
  const text = JSON.stringify(answer);
  const requests: Json[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const body = (await request.json()) as Json;
    requests.push(body);
    if (request.url.endsWith('/messages')) return Response.json(claude(text));
    if (request.url.endsWith('/chat/completions')) {
      return Response.json(completion(text));
    }
    const call = left.shift();
    if (call) return calling(...call, left.length);
    return body['stream'] === true
      ? streamed(response(text))
      : Response.json(response(text));
  };
  return { fetch, requests };
}

const claude = (text: string) => ({
  id: 'message',
  type: 'message',
  role: 'assistant',
  model: 'claude',
  content: [{ type: 'text', text }],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage: { input_tokens: 1, output_tokens: 1 },
});

const completion = (text: string) => ({
  id: 'completion',
  object: 'chat.completion',
  created: 1,
  model: 'gpt',
  choices: [
    {
      index: 0,
      finish_reason: 'stop',
      message: { role: 'assistant', content: text, refusal: null },
    },
  ],
  usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
});

const response = (text: string) => ({
  id: 'response',
  object: 'response',
  created_at: 1,
  model: 'gpt',
  status: 'completed',
  error: null,
  incomplete_details: null,
  output: [
    {
      id: 'output',
      type: 'message',
      role: 'assistant',
      status: 'completed',
      content: [{ type: 'output_text', text, annotations: [] }],
    },
  ],
  usage: {
    input_tokens: 1,
    output_tokens: 1,
    total_tokens: 2,
    input_tokens_details: { cached_tokens: 0 },
    output_tokens_details: { reasoning_tokens: 0 },
  },
});

function stream(events: readonly (Json & { type: string })[]): Response {
  return new Response(
    events
      .map(
        (event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`
      )
      .join(''),
    { headers: { 'content-type': 'text/event-stream' } }
  );
}

function calling(name: string, input: object, index: number): Response {
  const item = {
    id: `item${index}`,
    call_id: `call${index}`,
    type: 'function_call',
    name,
    arguments: JSON.stringify(input),
    status: 'completed',
  };
  const whole = { ...response(''), output: [item] };
  return stream([
    {
      type: 'response.created',
      response: { ...whole, status: 'in_progress', output: [] },
    },
    {
      type: 'response.output_item.added',
      output_index: 0,
      item: { ...item, arguments: '', status: 'in_progress' },
    },
    {
      type: 'response.function_call_arguments.done',
      item_id: item.id,
      output_index: 0,
      arguments: item.arguments,
    },
    { type: 'response.output_item.done', output_index: 0, item },
    { type: 'response.completed', response: whole },
  ]);
}

function streamed(whole: ReturnType<typeof response>): Response {
  const delta = whole.output[0]!.content[0]!.text;
  return stream([
    {
      type: 'response.created',
      response: { ...whole, status: 'in_progress', output: [] },
    },
    {
      type: 'response.output_text.delta',
      item_id: 'output',
      output_index: 0,
      content_index: 0,
      delta,
    },
    { type: 'response.completed', response: whole },
  ]);
}

/** The keywords that the strict mode of OpenAI refuses. */
const refused = [
  ...['allOf', 'oneOf', 'not', 'if', 'then', 'else', 'prefixItems'],
  ...['dependentRequired', 'dependentSchemas', 'patternProperties'],
];

function faultsIn(schema: unknown, path: string): string[] {
  if (typeof schema !== 'object' || schema === null) return [];
  const { type, properties, items, anyOf, required } = schema as Json;
  const { additionalProperties } = schema as Json;
  const types = [type].flat();
  const faults = refused
    .filter((keyword) => keyword in schema)
    .map((keyword) => `${path} has ${keyword}`);
  if (types.includes('object')) {
    if (additionalProperties !== false) faults.push(`${path} is open`);
    for (const key of Object.keys(properties ?? {})) {
      if (!required?.includes(key)) faults.push(`${path}/${key} is optional`);
    }
  }
  if (types.includes('array') && (!items || Array.isArray(items))) {
    faults.push(`${path} has no schema for its items`);
  }
  const parts = [
    ...Object.entries(properties ?? {}),
    ...Object.entries(anyOf ?? {}),
    ...(items ? [['items', items] as const] : []),
  ];
  return [
    ...faults,
    ...parts.flatMap(([key, part]) => faultsIn(part, `${path}/${key}`)),
  ];
}

/**
 * Holds a schema to what OpenAI says about its strict mode, since a request that
 * breaks one of those rules is refused before the model sees it.
 * @see https://developers.openai.com/api/docs/guides/structured-outputs
 */
export function assertStrict(schema: unknown): void {
  const faults = faultsIn(schema, '#');
  if ((schema as Json | undefined)?.['type'] !== 'object') {
    faults.push('# is not for an object');
  }
  deepStrictEqual(faults, []);
}
