export async function readHookInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8").trim();
  return text ? JSON.parse(text) : {}
}

export const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
