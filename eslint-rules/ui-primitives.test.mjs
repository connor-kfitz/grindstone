import rule from "./ui-primitives.mjs";

import { ruleTester } from "./rule-tester.mjs";

const jsx = { parserOptions: { ecmaFeatures: { jsx: true } } }

function valid(code) {
  return { code, languageOptions: jsx }
}

function invalid(code, element) {
  return { code, languageOptions: jsx, errors: [{ messageId: "raw", data: { element, wrapper: wrapperFor(element) } }] }
}

function wrapperFor(element) {
  return { button: "Button", input: "a React Aria field wrapper", select: "a React Aria Select wrapper", textarea: "TextAreaField" }[element];
}

ruleTester.run("ui-primitives", rule, {
  valid: [
    valid("const a = <Button onPress={run}>Run</Button>;"),
    valid("const a = <TextAreaField label=\"Code\"/>;"),
    valid("const a = <div><label>Name</label></div>;"),
    valid("const a = <ui.button/>;"),
    valid("const a = <Input/>;")
  ],
  invalid: [
    invalid("const a = <button type=\"button\">Run</button>;", "button"),
    invalid("const a = <input type=\"radio\"/>;", "input"),
    invalid("const a = <textarea/>;", "textarea"),
    invalid("const a = <select><option/></select>;", "select")
  ]
});
