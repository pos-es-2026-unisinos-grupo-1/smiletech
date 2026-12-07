/**
 * Cliente MCP mínimo, para gerar evidência de uso (docs/mcp/README.md).
 * Sobe um servidor MCP por stdio, lista as ferramentas e, se pedido, chama uma.
 * Uso (na pasta app/): ts-node --transpile-only -P tsconfig.json ../mcp_server/smoke.ts '<json>'
 *   json = { "command": "...", "args": [...], "tool": "nome", "arguments": { ... } }
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

interface SmokeInput {
  command: string;
  args: string[];
  tool?: string;
  arguments?: Record<string, unknown>;
}

async function main(): Promise<void> {
  const input = JSON.parse(process.argv[2]) as SmokeInput;
  const client = new Client({ name: 'smiletech-smoke', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: input.command, args: input.args }));

  const { tools } = await client.listTools();
  console.log(`ferramentas: ${tools.map((tool) => tool.name).join(', ')}`);

  if (input.tool) {
    const result = (await client.callTool({ name: input.tool, arguments: input.arguments ?? {} })) as {
      isError?: boolean;
      content: Array<{ type: string; text?: string }>;
    };
    console.log(`chamada: ${input.tool} ${JSON.stringify(input.arguments ?? {})}`);
    console.log(`isError: ${result.isError === true}`);
    console.log((result.content[0]?.text ?? '').slice(0, 900));
  }
  await client.close();
}

main().catch((error) => {
  console.error(`falhou: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
