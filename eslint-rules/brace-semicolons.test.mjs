import rule from "./brace-semicolons.mjs";

import { ruleTester } from "./rule-tester.mjs";

const unexpected = { messageId: "unexpected" }
const missing = { messageId: "missing" }

ruleTester.run("brace-semicolons", rule, {
  valid: [
    "interface Drill {\n  id: string\n}",
    "export interface DrillRange {\n  label: string;\n  bounds: { start: number; stop: number };\n  step: number;\n}",
    "function greet() {\n  return 1;\n}",
    "class A {\n  run() {}\n}",
    "const config = {\n  width: 640\n}",
    "const f = () => {\n  go();\n}",
    "export default {\n  a: 1\n}",
    "export default function f() {}",
    "export const x = 5;",
    "import a from \"a\";",
    "const list = [1, 2, 3];",
    "\"use client\";",
    "type T = { a: string }",
    "type U = string;",
    "if (x) {\n  y();\n}",
    "for (let i = 0; i < 3; i++) {}",
    "for (const k of list) {}",
    "do {\n  x();\n} while (x);",
    "foo(() => {});",
    "const a = {};\n(b || c).run();"
  ],
  invalid: [
    { code: "const config = {\n  width: 640\n};", output: "const config = {\n  width: 640\n}", errors: [unexpected] },
    { code: "const f = () => {};", output: "const f = () => {}", errors: [unexpected] },
    { code: "export const o = { a: 1 };", output: "export const o = { a: 1 }", errors: [unexpected] },
    { code: "export default { a: 1 };", output: "export default { a: 1 }", errors: [unexpected] },
    { code: "type T = { a: string };", output: "type T = { a: string }", errors: [unexpected] },
    { code: "function f() {};", output: "function f() {}", errors: [unexpected] },
    { code: "interface A { a: string };", output: "interface A { a: string }", errors: [unexpected] },
    { code: "class A {};", output: "class A {}", errors: [unexpected] },
    { code: "x = { a: 1 };", output: "x = { a: 1 }", errors: [unexpected] },
    { code: "const x = 5", output: "const x = 5;", errors: [missing] },
    { code: "import a from \"a\"", output: "import a from \"a\";", errors: [missing] },
    { code: "export { a } from \"a\"", output: "export { a } from \"a\";", errors: [missing] },
    { code: "foo()", output: "foo();", errors: [missing] },
    { code: "function f() {\n  return 1\n}", output: "function f() {\n  return 1;\n}", errors: [missing] },
    { code: "type U = string", output: "type U = string;", errors: [missing] },
    { code: "export default foo", output: "export default foo;", errors: [missing] }
  ]
});
