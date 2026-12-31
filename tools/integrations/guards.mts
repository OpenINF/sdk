// Copyright (c) The OpenINF Authors. All rights reserved.
// This code is available under the MIT license found in the LICENSE file.

import { isNonEmptyArray } from '@openinf/util-array';
import {
  and,
  fromJsonSchema,
  hasInterface,
  isArrayOf,
  isNull,
  isOneOf,
  isString,
  optional,
  or,
  toStandardSchema,
  withDescription,
} from '@openinf/util-core';
import { isPositiveInteger } from '@openinf/util-number';

/** What a program is asked for: some of it may be left out. */
interface ForecastQuery {
  city: string;
  days: number;
  units?: 'metric' | 'imperial' | undefined;
}

export const isForecastQuery = hasInterface<ForecastQuery>('ForecastQuery', {
  city: withDescription(isString, 'The city, in English'),
  days: isPositiveInteger,
  units: optional(isOneOf('metric', 'imperial')),
});
export const forecastQuery = toStandardSchema(isForecastQuery);

/** The same, from the schema that somebody else describes it with. */
const forecastQueryFromJsonSchema = toStandardSchema(
  fromJsonSchema({
    $schema: 'http://json-schema.org/draft-07/schema#',
    type: 'object',
    properties: {
      city: { type: 'string', description: 'The city, in English' },
      days: { type: 'integer', exclusiveMinimum: 0 },
      units: { enum: ['metric', 'imperial'] },
    },
    required: ['city', 'days'],
    additionalProperties: false,
  })
);

export const forecastQueries = {
  'a guard': forecastQuery,
  'a guard made from a JSON Schema': forecastQueryFromJsonSchema,
};

export const rightQuery = { city: 'Oslo', days: 3 };
export const wrongQuery = { city: 'Oslo', days: 0 };
export const queryError =
  /days.*Expected value to be (?:a positive integer|more than 0)/s;

interface Item {
  name: string;
  count: number;
}

/**
 * What a model is asked to answer. Nothing in it is left out, because the strict
 * mode of OpenAI asks for every property. What is not known is `null`.
 */
interface Order {
  customer: string;
  items: Item[];
  note: string | null;
}

const isItem = hasInterface<Item>('Item', {
  name: isString,
  count: isPositiveInteger,
});
const isOrder = hasInterface<Order>('Order', {
  customer: withDescription(isString, 'The full name'),
  items: and(isNonEmptyArray, isArrayOf(isItem)),
  note: or(isString, isNull),
});
const isDelivery = hasInterface<{ speed: 'normal' | 'fast' }>('Delivery', {
  speed: isOneOf('normal', 'fast'),
});

/** With both kinds of `and`, which has to become one schema in strict mode. */
export const order = toStandardSchema(and(isOrder, isDelivery));

export const rightOrder = {
  customer: 'Ada Lovelace',
  items: [{ name: 'pencil', count: 2 }],
  note: null,
  speed: 'fast' as const,
};
export const wrongOrder = { ...rightOrder, items: [] };
