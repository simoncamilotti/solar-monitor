import { readE2eEnv, startApi, type RunningApi } from '@repo/e2e-support';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

type TraceExport = { resourceSpans: { scopeSpans: { scope: { name: string } }[] }[] };

// An instrumentation that does not match the SDK sends nothing, without any error: only a
// collector can tell. This suite starts its own API, exporting to a local one.
describe('tracing', () => {
  const scopes = new Set<string>();
  let collector: Server;
  let api: RunningApi;

  beforeAll(async () => {
    collector = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        if (request.url === '/v1/traces') {
          const body = JSON.parse(Buffer.concat(chunks).toString()) as TraceExport;
          for (const { scopeSpans } of body.resourceSpans) {
            scopeSpans.forEach(({ scope }) => scopes.add(scope.name));
          }
        }
        response.setHeader('Content-Type', 'application/json').end('{}');
      });
    });
    await new Promise<void>((resolve) => collector.listen(0, 'localhost', resolve));

    const env = readE2eEnv();
    api = await startApi({
      workspaceRoot: fileURLToPath(new URL('../../..', import.meta.url)),
      port: env.E2E_API_PORT + 5,
      databaseUrl: env.E2E_DATABASE_URL ?? '',
      issuerUrl: inject('issuerUrl'),
      audience: 'e2e',
      webUrl: 'http://localhost',
      timeoutMs: env.E2E_API_TIMEOUT_MS,
      env: {
        OTEL_EXPORTER_OTLP_ENDPOINT: `http://localhost:${(collector.address() as AddressInfo).port}`,
        OTEL_BSP_SCHEDULE_DELAY: '200',
      },
    });
  });

  afterAll(async () => {
    await api?.stop();
    await new Promise((resolve) => collector.close(resolve));
  });

  it('exports the spans of HTTP, PostgreSQL and Prisma', async () => {
    await fetch(`${api.url}/api/users/me`);

    await expect
      .poll(() => [...scopes], { timeout: 10_000 })
      .toEqual(
        expect.arrayContaining([
          '@opentelemetry/instrumentation-http',
          '@opentelemetry/instrumentation-pg',
          'prisma',
        ]),
      );
  });
});
