const toolingDirectives = [
  /^eslint-(disable|enable)(-next-line|-line)?\b/,
  /^@ts-expect-error\b/,
  /^\/\s*<reference\s/
];

function isToolingDirective(comment) {
  const text = comment.type === "Line" && comment.value.startsWith("/") ? comment.value : comment.value.trim();
  return toolingDirectives.some((pattern) => pattern.test(text));
}

const rule = {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow comments; code documents itself through names and structure" },
    schema: [],
    messages: {
      unexpected: "No comments. Rename or restructure so the code explains itself. Only tooling directives with a reason are allowed: `eslint-disable-next-line rule -- reason`, `@ts-expect-error: reason`, `/// <reference />`."
    }
  },

  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === "Shebang" || isToolingDirective(comment)) continue;
          context.report({ loc: comment.loc, messageId: "unexpected" });
        }
      }
    }
  }
}

export default rule;
