# TinyMCE Config Slot

### Slot ID: `org.openedx.frontend.authoring.tinymce_config.v1`

## Description

This slot lets plugins change the TinyMCE configuration used by every editor built on
`TinyMceWidget` (the Text editor, the Problem editor, and the expandable text areas).

It is a **config-only** slot: nothing is rendered. The plugins registered on it are
read while the editor configuration is built, and applied in the order they are listed.

Only `PLUGIN_OPERATIONS.Modify` on `widgetId: 'default_contents'` is supported.
`Insert`, `Hide` and `Wrap` entries are ignored and logged.

The plugin's `fn` receives a widget and must return it, with `content.config` changed:

```ts
{
  id: 'default_contents',
  content: {
    config: {
      plugins: string[],                     // TinyMCE plugin names
      toolbar: string[][] | false,           // button groups, e.g. [['undo', 'redo'], ['formatSelect'], ...]
      imageToolbar: string[][],
      quickbarsInsertToolbar: string[][] | false,
      quickbarsSelectionToolbar: string[][] | false,
      config: {},                            // TinyMCE init options (style_formats, block_formats, ...)
      setup: ((editor) => void)[],           // run after the editor's own setup
      contentStyle: string[],                // CSS for the editing area (not the learner view)
      formats: {},                           // extra TinyMCE formats
    },
    ctx: {                                   // read-only
      editorType: 'text' | 'problem' | 'question' | 'expandable',
      enableImageUpload: boolean,
      placeholder?: string,
    },
  },
}
```

### Notes

- `fn` is a plain function, not a React component. It runs while the editor configuration
  is built, not during a render, so it cannot use React hooks.
- Add to `setup`, `contentStyle` and `formats`. Setting `config.setup`,
  `config.content_style` or `config.formats` has no effect: they are overwritten.
- The core `label` format cannot be overridden.
- Changing values in place and returning the widget, or returning a new object, both work.
- A plugin that throws, or returns an invalid config, is skipped and the error is logged.
  The editor still loads with the config from before that plugin, except for anything the
  plugin had already changed in place before it threw.
- TinyMCE only reads its configuration when the editor is first created.

## Example

### Add a "Callout" paragraph style to the Text editor

The following `env.config.jsx` adds a **Formats** dropdown with a "Callout" entry to the
Text editor only. Choosing it turns the current paragraph into `<p class="text-callout">`.

```js
import { PLUGIN_OPERATIONS } from "@openedx/frontend-plugin-framework";

const addCallout = (widget) => {
  const { config: cfg, ctx } = widget.content;
  if (ctx.editorType !== "text") {
    return widget;
  }
  return {
    ...widget,
    content: {
      ...widget.content,
      config: {
        ...cfg,
        toolbar:
          cfg.toolbar &&
          cfg.toolbar.map((group) =>
            group.includes("formatSelect") ? [...group, "styleselect"] : group,
          ),
        config: {
          ...cfg.config,
          style_formats: [
            {
              title: "Callout",
              name: "text-callout",
              block: "p",
              classes: "text-callout",
            },
          ],
        },
        contentStyle: [
          ...cfg.contentStyle,
          ":where(.text-callout) { background: #f0684a; color: #fff; }",
        ],
      },
    },
  };
};

const config = {
  pluginSlots: {
    "org.openedx.frontend.authoring.tinymce_config.v1": {
      keepDefault: true,
      plugins: [
        {
          op: PLUGIN_OPERATIONS.Modify,
          widgetId: "default_contents",
          fn: addCallout,
        },
      ],
    },
  },
};

export default config;
```
