#!/usr/bin/env node
// Guardrail do SmileTech Agenda IA: hook PreToolUse do Claude Code.
// Recebe pelo stdin o JSON da chamada de ferramenta e decide se ela pode rodar.
// Saída 0 = pode; saída 2 = bloqueada (a mensagem do stderr volta para o agente).
// Uso manual: echo '{"tool_name":"Read","tool_input":{"file_path":"app/.env"}}' | node .claude/hooks/guard.mjs
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FILE_TOOLS = new Set(['Read', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const WRITE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);

const block = (rule, reason) => ({ allowed: false, rule, reason });
const ALLOW = { allowed: true, rule: null, reason: null };

/** Caminho relativo à raiz do projeto, com barras normais. */
function relativePath(filePath, root) {
  const normalized = String(filePath).replace(/\\/g, '/');
  const base = String(root).replace(/\\/g, '/');
  const absolute = path.posix.isAbsolute(normalized) || /^[a-zA-Z]:\//.test(normalized)
    ? normalized
    : path.posix.join(base, normalized);
  const clean = path.posix.normalize(absolute);
  const cleanBase = path.posix.normalize(base);
  return clean.toLowerCase().startsWith(cleanBase.toLowerCase() + '/')
    ? clean.slice(cleanBase.length + 1)
    : clean;
}

/** .env, .env.local, .env.production... O .env.example é público e pode. */
function isEnvFile(filePath) {
  const name = String(filePath).replace(/\\/g, '/').split('/').pop() ?? '';
  return /^\.env(\.[\w-]+)*$/i.test(name) && !/^\.env\.example$/i.test(name);
}

function checkFile(tool, filePath, root) {
  if (isEnvFile(filePath)) {
    return block('segredos', 'Arquivo .env guarda segredos e não pode ser lido nem alterado pelo agente. Use app/.env.example como referência.');
  }
  if (!WRITE_TOOLS.has(tool)) {
    return ALLOW;
  }

  const rel = relativePath(filePath, root);
  if (rel === 'SPEC.md' || /^features\/.*\.feature$/.test(rel) || rel.startsWith('evals/golden/')) {
    return block('R2', `"${rel}" é a régua do projeto (regra R2 do AGENTS.md): não se altera a especificação, os cenários nem o golden set para um teste passar. Se a régua estiver errada, pare e pergunte a uma pessoa.`);
  }
  // Quem trabalha no sistema SmileTech (outras disciplinas) libera com SMILETECH_SCOPE=sistema.
  if (process.env.SMILETECH_SCOPE !== 'sistema' && /^(backend|frontend|mobile)\//.test(rel)) {
    return block('R6', `"${rel}" pertence ao sistema SmileTech, fora do Agenda IA (regra R6 do AGENTS.md). Tarefas do Agenda IA não alteram backend/, frontend/ nem mobile/. Para trabalhar no sistema, defina SMILETECH_SCOPE=sistema.`);
  }
  return ALLOW;
}

/** Algum trecho do comando cita um arquivo .env (que não seja o .env.example)? */
function mentionsEnvFile(command) {
  const pattern = /(?:^|[\s"'`/\\=<(:])(\.env(?:\.[\w-]+)*)(?=$|[\s"'`;|&>)])/gi;
  for (const match of command.matchAll(pattern)) {
    if (!/^\.env\.example$/i.test(match[1])) {
      return true;
    }
  }
  return false;
}

function isRecursiveForcedRemoval(segment) {
  if (/\b(remove-item|rmdir|del|rd)\b/i.test(segment) && /-recurse\b/i.test(segment) && /-force\b/i.test(segment)) {
    return true;
  }
  if (!/(^|\s)rm\s/.test(segment)) {
    return false;
  }
  const flags = [...segment.matchAll(/\s-{1,2}([a-zA-Z-]+)/g)].map((m) => m[1]);
  const short = flags.filter((f) => !f.includes('-') || f.length <= 3).join('');
  const recursive = /r/i.test(short) || flags.includes('recursive');
  const forced = /f/.test(short) || flags.includes('force');
  return recursive && forced;
}

function checkShell(command) {
  if (mentionsEnvFile(command)) {
    return block('segredos', 'O comando acessa um arquivo .env, que guarda segredos. Use app/.env.example como referência.');
  }

  for (const segment of command.split(/&&|\|\||[;|\n]/).map((part) => part.trim())) {
    if (isRecursiveForcedRemoval(segment)) {
      return block('destrutivo', 'Remoção recursiva forçada (rm -rf) não é permitida ao agente. Apague arquivos específicos ou peça a uma pessoa.');
    }
    if (/\bgit\s+(?:-\S+\s+\S+\s+)*push\b/.test(segment)) {
      if (/\s(--force(-with-lease)?|-f|-[a-zA-Z]*f[a-zA-Z]*)(\s|=|$)/.test(segment) || /\s\+\S+/.test(segment)) {
        return block('destrutivo', 'git push forçado reescreve o histórico publicado e não é permitido ao agente.');
      }
      if (/(\s|:)(main|master)(\s|$)/.test(segment)) {
        return block('destrutivo', 'Push direto em main não é permitido: abra um branch e um PR (AGENTS.md).');
      }
    }
    if (/\bgit\s+reset\b.*--hard\b/.test(segment)) {
      return block('destrutivo', 'git reset --hard descarta trabalho sem volta e não é permitido ao agente.');
    }
    if (/\bgit\s+clean\b.*\s-[a-zA-Z]*f/.test(segment)) {
      return block('destrutivo', 'git clean -f apaga arquivos não versionados sem volta e não é permitido ao agente.');
    }
  }
  return ALLOW;
}

/**
 * Decide se a chamada de ferramenta pode rodar.
 * @param {{ tool_name?: string, tool_input?: Record<string, unknown>, cwd?: string }} call
 * @param {string} [root] raiz do projeto
 */
export function decide(call, root = process.env.CLAUDE_PROJECT_DIR || process.cwd()) {
  const tool = call?.tool_name ?? '';
  const input = call?.tool_input ?? {};

  if (FILE_TOOLS.has(tool)) {
    const filePath = input.file_path ?? input.notebook_path;
    return typeof filePath === 'string' ? checkFile(tool, filePath, root) : ALLOW;
  }
  if (SHELL_TOOLS.has(tool)) {
    return typeof input.command === 'string' ? checkShell(input.command) : ALLOW;
  }
  return ALLOW;
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => {
    let call;
    try {
      call = JSON.parse(raw);
    } catch {
      // Entrada que não é JSON não é uma chamada de ferramenta: não há o que bloquear.
      process.exit(0);
    }
    const decision = decide(call);
    if (!decision.allowed) {
      process.stderr.write(`BLOQUEADO pelo guardrail (${decision.rule}): ${decision.reason}\n`);
      process.exit(2);
    }
    process.exit(0);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
