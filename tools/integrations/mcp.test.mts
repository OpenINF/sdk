// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, match } from 'node:assert/strict';
import { test } from 'node:test';

import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, McpServer } from '@modelcontextprotocol/server';

import {
  forecastQueries,
  order,
  queryError,
  rightOrder,
  rightQuery,
  wrongQuery,
} from './guards.mts';

for (const [name, inputSchema] of Object.entries(forecastQueries)) {
  test(`MCP: the input and the output of a tool, with ${name}`, async () => {
    const server = new McpServer({ name: 'shop', version: '1.0.0' });
    server.registerTool(
      'read_order',
      {
        description: 'Reads an order',
        inputSchema,
        outputSchema: order,
      },
      async ({ city }) => ({
        content: [{ type: 'text', text: city }],
        structuredContent: rightOrder,
      })
    );
    const client = new Client({ name: 'client', version: '1.0.0' });
    const [near, far] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(near), client.connect(far)]);

    const [tool] = (await client.listTools()).tools;
    deepStrictEqual(tool?.inputSchema.required, ['city', 'days']);
    const call = (query: Record<string, unknown>) =>
      client.callTool({ name: 'read_order', arguments: query });
    deepStrictEqual((await call(rightQuery)).structuredContent, rightOrder);
    match(JSON.stringify(await call(wrongQuery)), queryError);
    await client.close();
  });
}
