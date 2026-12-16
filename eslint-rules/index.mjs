import braceSemicolons from "./brace-semicolons.mjs";
import importOrder from "./import-order.mjs";

const plugin = {
  meta: { name: "eslint-plugin-grindstone" },
  rules: {
    "brace-semicolons": braceSemicolons,
    "import-order": importOrder
  }
}

export default plugin;
