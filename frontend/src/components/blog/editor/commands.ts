import { autocompletion, type CompletionContext } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";

export const templates = {
  Tutorial:
    "## What you’ll build\n\nDescribe the outcome.\n\n## Prerequisites\n\n- Tools and versions\n\n## Step 1\n\nExplain the first step.\n\n## Verify the result\n\n## Next steps\n",
  "Project documentation":
    "## Overview\n\n## Installation\n\n```bash\n# Install dependencies\n```\n\n## Usage\n\n## Configuration\n\n| Option | Default |\n| --- | --- |\n| Name | Value |\n\n## Troubleshooting\n",
  "Technical article":
    "## The problem\n\n## Constraints\n\n## Approach\n\n## Trade-offs\n\n## Results\n\n## References\n",
};
const blocks = {
  heading: "## Heading",
  code: "```js\ncode\n```\n",
  quote: "> Quote",
  task: "- [ ] Task",
  divider: "---\n",
  table: "| Column | Column |\n| --- | --- |\n| Value | Value |\n",
  image: "![alt text](https://)",
  link: "[link text](https://)",
  ...templates,
};

function slash(context: CompletionContext) {
  const line = context.state.doc.lineAt(context.pos);
  if (!/^\/[\w -]*$/.test(line.text) || context.pos !== line.to) return null;
  if (syntaxTree(context.state).resolveInner(context.pos, -1).name === "CodeText") return null;
  return {
    from: line.from,
    options: Object.entries(blocks).map(([name, apply]) => ({ label: "/" + name, apply })),
  };
}

export const commands = autocompletion({
  override: [slash],
  activateOnTypingDelay: 50,
  interactionDelay: 0,
  icons: false,
});
