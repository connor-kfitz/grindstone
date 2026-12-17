const wrappers = {
  button: "Button",
  input: "the shadcn Input",
  select: "the shadcn Select",
  textarea: "the shadcn Textarea"
}

const rule = {
  meta: {
    type: "suggestion",
    docs: { description: "Use the shadcn components in src/components/ui/ instead of raw form controls" },
    schema: [],
    messages: {
      raw: "Don't render a raw <{{element}}>. Use {{wrapper}} from src/components/ui/, or add the shadcn component that fits with `pnpm dlx shadcn@latest add`."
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
