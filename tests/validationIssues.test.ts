import { describe, expect, it } from 'vitest';
import { toApiJsonBody } from '../src/api/handlers.js';
import { safeSimulate } from '../src/safe.js';

/**
 * Validation issues are returned verbatim in API 400 bodies, MCP tool output and
 * CLI errors. These snapshots make any change in their shape or wording (for
 * example from a zod upgrade) show up in review.
 */
function issuesFor(input: unknown): unknown {
  const body = toApiJsonBody(safeSimulate(input as never));
  expect(body.ok).toBe(false);
  return (body as { error: { issues: unknown } }).error.issues;
}

const valid = { series: 'F', subscriptionDate: '2024-03-15', units: 100 };

describe('validation issue shape', () => {
  it('wrong type', () => {
    expect(issuesFor({ ...valid, subscriptionDate: 20240315 })).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_type",
          "expected": "string",
          "message": "Invalid input: expected string, received number",
          "path": [
            "subscriptionDate",
          ],
        },
      ]
    `);
  });

  it('missing fields', () => {
    expect(issuesFor({ series: 'F' })).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_type",
          "expected": "string",
          "message": "Invalid input: expected string, received undefined",
          "path": [
            "subscriptionDate",
          ],
        },
        {
          "code": "invalid_type",
          "expected": "number",
          "message": "Invalid input: expected number, received undefined",
          "path": [
            "units",
          ],
        },
      ]
    `);
  });

  it('unknown series names the rejected value', () => {
    expect(issuesFor({ ...valid, series: 'Z' })).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_value",
          "message": "Invalid enum value. Expected 'A' | 'B' | 'C' | 'D' | 'E' | 'F', received 'Z'",
          "path": [
            "series",
          ],
          "values": [
            "A",
            "B",
            "C",
            "D",
            "E",
            "F",
          ],
        },
      ]
    `);
  });

  it.each([undefined, null, 5])('non-string series (%s) does not throw', (series) => {
    expect(issuesFor({ ...valid, series })).toMatchObject([
      { code: 'invalid_value', path: ['series'] },
    ]);
  });

  it('custom refinement', () => {
    expect(issuesFor({ ...valid, units: 1 })).toMatchInlineSnapshot(`
      [
        {
          "code": "custom",
          "message": "units must be >= 100",
          "path": [
            "units",
          ],
        },
      ]
    `);
  });
});
