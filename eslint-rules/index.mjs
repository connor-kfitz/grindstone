import braceSemicolons from "./brace-semicolons.mjs";
import importOrder from "./import-order.mjs";
import noComments from "./no-comments.mjs";

const plugin = {
  meta: { name: "eslint-plugin-grindstone" },
  rules: {
    "brace-semicolons": braceSemicolons,
    "import-order": importOrder,
    "no-comments": noComments
  }
}

export default plugin;
