const wrappers = {
  button: "Button",
  input: "a React Aria field wrapper",
  select: "a React Aria Select wrapper",
  textarea: "TextAreaField"
}

const rule = {
  meta: {
    type: "suggestion",
    docs: { description: "Use the React Aria wrappers in src/components/ui/ instead of raw form controls" },
    schema: [],
    messages: {
      raw: "Don't render a raw <{{element}}>. Use {{wrapper}} from src/components/ui/, or add a wrapper there around the React Aria component that fits."
    }
  },

  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier") return;
        const element = node.name.name;
        if (!Object.hasOwn(wrappers, element)) return;
        context.report({ node, messageId: "raw", data: { element, wrapper: wrappers[element] } });
      }
    }
  }
}

export default rule;
