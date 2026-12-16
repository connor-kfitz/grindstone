import rule from "./no-comments.mjs";

import { ruleTester } from "./rule-tester.mjs";

const unexpected = { messageId: "unexpected" }

ruleTester.run("no-comments", rule, {
  valid: [
    "const x = 1;",
    "const url = \"https://example.com\";",
    "const pattern = /\\/\\//;",
    "// eslint-disable-next-line no-console -- debugging the worker bridge\nconsole.log(1);",
    "/* eslint-disable no-console -- scripts print progress */\nconsole.log(1);",
    "console.log(1); // eslint-disable-line no-console -- debugging",
    "// @ts-expect-error: the worker global has no types yet\nself.postMessage(1);",
    "/// <reference types=\"node\" />\nconst a = 1;",
    "#!/usr/bin/env node\nconst a = 1;"
  ],
  invalid: [
    { code: "// explain why\nconst x = 1;", errors: [unexpected] },
    { code: "/* block */\nconst x = 1;", errors: [unexpected] },
    { code: "/**\n * JSDoc\n */\nfunction f() {}", errors: [unexpected] },
    { code: "const x = 1;\n// const y = 2;", errors: [unexpected] },
    { code: "// TODO: later\n// second line\nconst x = 1;", errors: [unexpected, unexpected] },
    { code: "// @ts-ignore\nconst x = 1;", errors: [unexpected] },
    { code: "// eslint is great\nconst x = 1;", errors: [unexpected] },
    { code: "//// <reference types=\"node\" />\nconst a = 1;", errors: [unexpected] }
  ]
});
