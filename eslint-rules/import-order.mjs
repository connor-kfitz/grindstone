function isBracesOnly(node) {
  return node.specifiers.length > 0 && node.specifiers.every((s) => s.type === "ImportSpecifier");
}

function isSideEffectOnly(node) {
  return node.specifiers.length === 0;
}

function locationRank(modulePath) {
  if (modulePath.startsWith(".")) return 2;
  if (modulePath.startsWith("@/")) return 1;
  return 0;
}

function compareModulePaths(a, b) {
  const rankDifference = locationRank(a.source.value) - locationRank(b.source.value);
  if (rankDifference !== 0) return rankDifference;

  const left = a.source.value.toLowerCase();
  const right = b.source.value.toLowerCase();
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function splitIntoSortableRuns(imports) {
  const runs = [];
  let current = [];

  for (const node of imports) {
    const previous = current[current.length - 1];
    const startsNewRun = isSideEffectOnly(node) || (previous && isBracesOnly(previous) !== isBracesOnly(node));

    if (startsNewRun && current.length > 0) {
      runs.push(current);
      current = [];
    }
    if (!isSideEffectOnly(node)) current.push(node);
  }

  if (current.length > 0) runs.push(current);
  return runs;
}

const rule = {
  meta: {
    type: "layout",
    docs: { description: "Default imports first, then a blank line, then named imports, each group sorted packages → @/ → relative, then alphabetically" },
    fixable: "code",
    schema: [],
    messages: {
      defaultAfterNamed: "Default imports go before named imports.",
      missingBlankLine: "Put a blank line between default imports and named imports.",
      unsorted: "Sort imports by module path (packages, then @/, then relative, each alphabetical): \"{{expected}}\" goes before \"{{actual}}\"."
    }
  },

  create(context) {
    const source = context.sourceCode;

    function checkGrouping(imports) {
      let seenNamed = false;

      imports.forEach((node, index) => {
        const previous = imports[index - 1];

        if (!isBracesOnly(node)) {
          if (seenNamed) context.report({ node, messageId: "defaultAfterNamed" });
          return;
        }

        if (!seenNamed && previous && !isBracesOnly(previous)) {
          const previousEnd = source.getLastToken(previous);
          const nextStart = source.getTokenAfter(previousEnd, { includeComments: true });
          if (nextStart.loc.start.line - previousEnd.loc.end.line < 2) {
            context.report({
              node,
              messageId: "missingBlankLine",
              fix: (fixer) => fixer.insertTextAfter(previousEnd, "\n")
            });
          }
        }

        seenNamed = true;
      });
    }

    function hasCommentsBetween(run) {
      const first = run[0];
      const last = run[run.length - 1];
      return source.getCommentsInside({ range: [first.range[0], last.range[1]] }).length > 0;
    }

    function checkSorting(run) {
      const sorted = [...run].sort(compareModulePaths);
      const firstMismatch = run.findIndex((node, index) => node !== sorted[index]);
      if (firstMismatch === -1) return;

      const actual = run[firstMismatch];
      const expected = sorted[firstMismatch];

      context.report({
        node: actual,
        messageId: "unsorted",
        data: { expected: expected.source.value, actual: actual.source.value },
        fix: hasCommentsBetween(run)
          ? null
          : (fixer) => run.map((node, index) => fixer.replaceText(node, source.getText(sorted[index])))
      });
    }

    return {
      Program(program) {
        const imports = program.body.filter((node) => node.type === "ImportDeclaration");
        checkGrouping(imports);
        splitIntoSortableRuns(imports).forEach(checkSorting);
      }
    }
  }
}

export default rule;
