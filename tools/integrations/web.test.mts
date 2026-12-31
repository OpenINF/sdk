// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { deepStrictEqual, match, rejects, throws } from 'node:assert/strict';
import { test } from 'node:test';

import { sValidator } from '@hono/standard-validator';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { isString, toStandardSchema } from '@openinf/util-core';
import { createEnv } from '@t3-oss/env-core';
import { initTRPC } from '@trpc/server';
import { Hono } from 'hono';
import { describeRoute, openAPIRouteHandler, resolver } from 'hono-openapi';

import {
  forecastQuery,
  queryError,
  rightQuery,
  wrongQuery,
} from './guards.mts';

test('tRPC', async () => {
  const t = initTRPC.create();
  const router = t.router({
    forecast: t.procedure
      .input(forecastQuery)
      .query(({ input }) => `Sun in ${input.city} for ${input.days} days`),
  });
  const caller = router.createCaller({});
  deepStrictEqual(await caller.forecast(rightQuery), 'Sun in Oslo for 3 days');
  await rejects(caller.forecast(wrongQuery), /positive integer/);
});

test('Hono', async () => {
  const app = new Hono();
  app.post('/forecast', sValidator('json', forecastQuery), (c) => {
    const { city, days } = c.req.valid('json');
    return c.text(`Sun in ${city} for ${days} days`);
  });
  const post = (query: object) =>
    app.request('/forecast', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(query),
    });
  deepStrictEqual(
    await (await post(rightQuery)).text(),
    'Sun in Oslo for 3 days'
  );
  const refused = await post(wrongQuery);
  deepStrictEqual(refused.status, 400);
  match(await refused.text(), /positive integer/);
});

test('Hono OpenAPI', async () => {
  const app = new Hono();
  app.get(
    '/query',
    describeRoute({
      responses: {
        200: {
          description: 'The query',
          content: { 'application/json': { schema: resolver(forecastQuery) } },
        },
      },
    }),
    (c) => c.json(rightQuery)
  );
  app.get('/openapi', openAPIRouteHandler(app));
  match(
    await (await app.request('/openapi')).text(),
    /"required":\["city","days"\]/
  );
});

test('React Hook Form', async () => {
  const resolve = standardSchemaResolver(forecastQuery);
  const options = { fields: {}, shouldUseNativeValidation: false };
  deepStrictEqual((await resolve(rightQuery, undefined, options)).errors, {});
  const { errors } = await resolve(wrongQuery, undefined, options);
  match(JSON.stringify(errors), queryError);
});

test('T3 Env', () => {
  const read = (runtimeEnv: Record<string, string | undefined>) =>
    createEnv({
      server: { DATABASE_URL: toStandardSchema(isString) },
      runtimeEnv,
      onValidationError: (issues) => {
        throw new Error(JSON.stringify(issues));
      },
    });
  const url: string = read({ DATABASE_URL: 'postgres://db' }).DATABASE_URL;
  deepStrictEqual(url, 'postgres://db');
  throws(() => read({}), /Expected value to be a string.*DATABASE_URL/s);
});
