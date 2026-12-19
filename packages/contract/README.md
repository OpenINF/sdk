# @openinf/contract

Contracts built from OpenINF guards. A contract states rules about an object in
words a person can approve, checks values against those rules, and reports every
broken rule as a sentence that a person or an AI agent can act on. The words
come from the guards themselves, so what a contract says is always what it
checks.

This package is a prototype. It is private and is not published with the SDK.

## Usage

Build a contract from guards:

```ts
import { contract } from '@openinf/contract';
import { and } from '@openinf/util-core';
import { isPositive, isSafeInteger } from '@openinf/util-number';
import { isNonEmptyString } from '@openinf/util-string';

const refund = contract('refund', {
  amount: and(isSafeInteger, isPositive),
  approvedBy: isNonEmptyString,
});

console.log(refund.describe());
console.log(
  refund.check({ amount: 0, approvedBy: 'dana' }).violations[0]?.message
);
```

```console
[
  'refund.amount must be a safe integer and be a positive number',
  'refund.approvedBy must be a non-empty string'
]
refund.amount must be a safe integer and be a positive number
```

Or write it as a Markdown table, for example in `AGENTS.md`:

```ts
import { fromTable } from '@openinf/contract';

const refund = fromTable(
  'refund',
  [
    '| Value | Rule |',
    '| --- | --- |',
    '| `refund.amount` | safe integer, positive, at most 5000 |',
    '| `refund.reason` | one of: duplicate, fraud, requested |',
    '| `refund.note` | optional, non-empty string |',
  ].join('\n')
);

console.log(refund.describe());
```

```console
[
  'refund.amount must be a safe integer and be a positive number and be at most 5000',
  "refund.reason must be one of 'duplicate', 'fraud', 'requested'",
  'refund.note must be missing or be a non-empty string'
]
```

A word the table doesn't know is an error, so a contract never silently checks
less than it says.

## What a contract does

- `describe()` gives the rules as sentences, to show a person for approval or to
  give an agent as instructions.
- `check(value)` returns every broken rule, each with its path, the value found
  and a sentence.
- `assert(value)` throws `ERR_INVALID_PROPERTY_VALUE` for the first broken rule.
- `'~standard'` implements version 1 of
  [Standard Schema](https://standardschema.dev), so a contract can be passed to
  libraries that accept one.

Values are treated as hostile, as the SDK's guards treat theirs. Along each
rule's path, a contract only reads own data properties, so a getter on the path
never runs, and a proxy whose trap throws counts as a broken rule instead of an
exception. An error from `assert()` describes an object or function it rejects
by type alone, without reading its properties. The validator for a rule receives
the value at its path and reads it as it sees fit, so whether a getter inside
that value runs is up to the validator.

## Guarding an agent's tools

Contracts can also stand between an agent and the tools it calls over the
[Model Context Protocol](https://modelcontextprotocol.io). Write one section per
tool, with an `Input` table for the arguments and an `Output` table for the
result:

```text
## search

### Output

| Value        | Rule            |
| ------------ | --------------- |
| result.items | non-empty array |

## refund

### Input

| Value         | Rule                                 |
| ------------- | ------------------------------------ |
| refund.amount | safe integer, positive, at most 5000 |
```

Then run the tool server behind the proxy, and point the agent at the proxy
instead of the server:

```bash
openinf-contract-proxy serve --contracts tools.md --log calls.jsonl -- node server.js
```

Arguments that break a tool's input rules never reach the tool: the agent gets
an error naming each broken rule instead. A result that breaks the output rules
never reaches the agent, which gets an error telling it not to treat the call as
a success. A call the server never answers counts as failed once the server
stops. Every call is logged by tool, outcome and broken rule. The log leaves out
the values the agent sent and got back, but a tool's own error is kept by its
first line, so a tool that puts secrets in its errors puts them in the log.

The log shows which calls failed and whether a later call made each failure
good, whatever the agent says about its work. It can't tell whether the work
itself was right, only whether the calls kept their rules. `report` sums it up,
and with `--claim-success` exits with status 2 when any tool's last call failed.
`serve` writes a line when the session starts and another when it ends, but
leaves out the last one if any call could not be written, so `--claim-success`
also exits with status 2 for a log that may be missing calls. `serve` adds to
the log rather than replacing it, and `report` reads the whole file as one
session, so give each session a log of its own:

```bash
openinf-contract-proxy report calls.jsonl --claim-success
```

The same pieces are exported for use in other hosts: `fromToolTables()` reads
the tables, `guardArguments()` and `guardResult()` make the decisions, and
`summarizeCalls()` and `checkSuccessClaim()` read the log.

## Requirements

TypeScript 6 or newer, which CI type-checks the published declarations with, and
a `module` and `moduleResolution` pair that reads an `exports` map:

- `node16` with `node16`
- `nodenext` with `nodenext`
