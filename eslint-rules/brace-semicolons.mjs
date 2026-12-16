const statementLevelSemicolonTypes = [
  "BreakStatement",
  "ContinueStatement",
  "DebuggerStatement",
  "DoWhileStatement",
  "ExportAllDeclaration",
  "ExportDefaultDeclaration",
  "ExportNamedDeclaration",
  "ExpressionStatement",
  "ImportDeclaration",
  "ReturnStatement",
  "ThrowStatement",
  "TSExportAssignment",
  "TSImportEqualsDeclaration",
  "TSTypeAliasDeclaration",
  "VariableDeclaration"
];

const asiHazardLineStarts = new Set(["(", "[", "`", "+", "-", "/"]);

function isBrace(token) {
  return token?.type === "Punctuator" && token.value === "}";
}

function isSemicolon(token) {
  return token?.type === "Punctuator" && token.value === ";";
}

function isLoopHead(node) {
  const parent = node.parent;
  return (
    (parent.type === "ForStatement" && parent.init === node) ||
    ((parent.type === "ForInStatement" || parent.type === "ForOfStatement") && parent.left === node)
  );
}

function isCheckedThroughWrappedDeclaration(node) {
  if (node.type === "ExportNamedDeclaration") return node.declaration !== null;
  if (node.type === "ExportDefaultDeclaration") {
    return /Declaration$/.test(node.declaration.type) && node.declaration.type !== "TSDeclareFunction";
  }
  return false;
}

const rule = {
  meta: {
    type: "layout",
    docs: { description: "Omit semicolons after `}` and require them everywhere else" },
    fixable: "code",
    schema: [],
    messages: {
      unexpected: "No semicolon after `}`.",
      missing: "Missing semicolon."
    }
  },

  create(context) {
    const source = context.sourceCode;

    function semicolonNeededForAsi(semicolon) {
      const next = source.getTokenAfter(semicolon);
      if (!next || next.loc.start.line === semicolon.loc.end.line) return false;
      return asiHazardLineStarts.has(next.value[0]);
    }

    function check(node) {
      if (isLoopHead(node) || isCheckedThroughWrappedDeclaration(node)) return;

      const last = source.getLastToken(node);

      if (isSemicolon(last)) {
        const beforeSemicolon = source.getTokenBefore(last);
        if (isBrace(beforeSemicolon) && !semicolonNeededForAsi(last)) {
          context.report({
            node,
            loc: last.loc,
            messageId: "unexpected",
            fix: (fixer) => fixer.remove(last)
          });
        }
        return;
      }

      if (!isBrace(last)) {
        context.report({
          node,
          loc: last.loc,
          messageId: "missing",
          fix: (fixer) => fixer.insertTextAfter(last, ";")
        });
      }
    }

    function checkStraySemicolonAfterBrace(node) {
      const before = source.getTokenBefore(node);
      if (!isBrace(before) || before.loc.end.line !== node.loc.start.line) return;
      context.report({
        node,
        messageId: "unexpected",
        fix: (fixer) => fixer.remove(node)
      });
    }

    return {
      ...Object.fromEntries(statementLevelSemicolonTypes.map((type) => [type, check])),
      EmptyStatement: checkStraySemicolonAfterBrace
    }
  }
}

export default rule;
