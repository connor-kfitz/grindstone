import rule from "./import-order.mjs";

import { ruleTester } from "./rule-tester.mjs";

ruleTester.run("import-order", rule, {
  valid: [
    "import Editor from \"e\";\n\nimport type { Drill } from \"d\";",
    "import \"./globals.css\";\n\nimport type { Metadata } from \"next\";",
    "import a from \"a\";\nimport b from \"b\";",
    "import { a } from \"a\";\nimport { b } from \"b\";",
    "import A, { b } from \"a\";\nimport * as path from \"path\";\n\nimport { c } from \"c\";",
    "import a from \"a\";\n\n// comment\nimport { b } from \"b\";",
    "import Zod from \"zod\";\n\nimport { a } from \"a\";",
    "import B from \"B\";\nimport c from \"c\";",
    "import z from \"z\";\nimport \"./reset.css\";\nimport a from \"a\";",
    "import \"./b.css\";\nimport \"./a.css\";",
    "import z from \"zod\";\nimport d from \"@/lib/drills\";\nimport x from \"./x\";",
    "import s from \"@stylistic/eslint-plugin\";\nimport e from \"eslint\";"
  ],
  invalid: [
    {
      code: "import { b } from \"b\";\nimport a from \"a\";",
      errors: [{ messageId: "defaultAfterNamed" }]
    },
    {
      code: "import a from \"a\";\nimport { b } from \"b\";",
      output: "import a from \"a\";\n\nimport { b } from \"b\";",
      errors: [{ messageId: "missingBlankLine" }]
    },
    {
      code: "import a from \"a\";\n\nimport { b } from \"b\";\nimport \"./x.css\";",
      errors: [{ messageId: "defaultAfterNamed" }]
    },
    {
      code: "import b from \"b\";\nimport a from \"a\";",
      output: "import a from \"a\";\nimport b from \"b\";",
      errors: [{ messageId: "unsorted", data: { expected: "a", actual: "b" } }]
    },
    {
      code: "import a from \"a\";\n\nimport { z } from \"z\";\nimport type { m } from \"m\";",
      output: "import a from \"a\";\n\nimport type { m } from \"m\";\nimport { z } from \"z\";",
      errors: [{ messageId: "unsorted" }]
    },
    {
      code: "import c from \"c\";\nimport B from \"B\";\nimport a from \"a\";",
      output: "import a from \"a\";\nimport B from \"B\";\nimport c from \"c\";",
      errors: [{ messageId: "unsorted" }]
    },
    {
      code: "import b from \"b\";\nimport \"./reset.css\";\nimport d from \"d\";\nimport c from \"c\";",
      output: "import b from \"b\";\nimport \"./reset.css\";\nimport c from \"c\";\nimport d from \"d\";",
      errors: [{ messageId: "unsorted" }]
    },
    {
      code: "import x from \"./x\";\nimport d from \"@/lib/drills\";\nimport z from \"zod\";",
      output: "import z from \"zod\";\nimport d from \"@/lib/drills\";\nimport x from \"./x\";",
      errors: [{ messageId: "unsorted", data: { expected: "zod", actual: "./x" } }]
    },
    {
      code: "import b from \"b\";\n// comment\nimport a from \"a\";",
      output: null,
      errors: [{ messageId: "unsorted" }]
    }
  ]
});
