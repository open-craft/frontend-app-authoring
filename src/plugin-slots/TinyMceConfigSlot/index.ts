import { getConfig } from '@edx/frontend-platform';
import { logError } from '@edx/frontend-platform/logging';

export const TINYMCE_CONFIG_SLOT_ID = 'org.openedx.frontend.authoring.tinymce_config.v1';
export const TINYMCE_CONFIG_WIDGET_ID = 'default_contents';

const MODIFY_OPERATION = 'modify';

type Toolbar = string[][];

export interface TinyMcePluginConfig {
  plugins: string[];
  toolbar: Toolbar | false;
  imageToolbar: Toolbar;
  quickbarsInsertToolbar: Toolbar | false;
  quickbarsSelectionToolbar: Toolbar | false;
  /**
   * TinyMCE init options. Do not set `setup`, `content_style` or `formats` here:
   * they are overwritten. Use the fields below instead.
   */
  config: Record<string, any>;
  /** Run in order after the editor's own setup. */
  setup: Array<(editor: any) => void>;
  contentStyle: string[];
  formats: Record<string, any>;
}

export interface TinyMceConfigContext {
  /** 'text' | 'problem' | 'question' | 'expandable' */
  editorType: string;
  enableImageUpload: boolean;
  placeholder?: string;
}

export interface TinyMceConfigWidget {
  id: typeof TINYMCE_CONFIG_WIDGET_ID;
  content: {
    config: TinyMcePluginConfig;
    ctx: Readonly<TinyMceConfigContext>;
  };
}

const getSlotPlugins = (): any[] => {
  const slot = getConfig()?.pluginSlots?.[TINYMCE_CONFIG_SLOT_ID];
  return Array.isArray(slot?.plugins) ? slot.plugins : [];
};

const copyToolbar = <T extends Toolbar | false>(toolbar: T): T => (
  (toolbar ? toolbar.map((group) => [...group]) : toolbar) as T
);

/**
 * Copy every part a plugin may change in place, so a plugin that fails half-way
 * cannot leave a partly modified config behind. structuredClone cannot be used
 * because `setup` holds functions.
 */
const copyConfig = (cfg: TinyMcePluginConfig): TinyMcePluginConfig => ({
  ...cfg,
  plugins: [...cfg.plugins],
  toolbar: copyToolbar(cfg.toolbar),
  imageToolbar: copyToolbar(cfg.imageToolbar),
  quickbarsInsertToolbar: copyToolbar(cfg.quickbarsInsertToolbar),
  quickbarsSelectionToolbar: copyToolbar(cfg.quickbarsSelectionToolbar),
  config: { ...cfg.config },
  setup: [...cfg.setup],
  contentStyle: [...cfg.contentStyle],
  formats: { ...cfg.formats },
});

const isToolbar = (toolbar: unknown, allowFalse: boolean) => (
  (allowFalse && toolbar === false) || Array.isArray(toolbar)
);

const isConfig = (cfg: any): cfg is TinyMcePluginConfig => Boolean(
  cfg
  && Array.isArray(cfg.plugins)
  && isToolbar(cfg.toolbar, true)
  && isToolbar(cfg.imageToolbar, false)
  && isToolbar(cfg.quickbarsInsertToolbar, true)
  && isToolbar(cfg.quickbarsSelectionToolbar, true)
  && cfg.config && typeof cfg.config === 'object'
  && Array.isArray(cfg.setup)
  && Array.isArray(cfg.contentStyle)
  && cfg.formats && typeof cfg.formats === 'object',
);

const isSupportedPlugin = (plugin: any): boolean => (
  plugin?.op === MODIFY_OPERATION
  && plugin.widgetId === TINYMCE_CONFIG_WIDGET_ID
  && typeof plugin.fn === 'function'
);

/**
 * Run one plugin on a copy of the config. Returns the plugin's config, or the
 * config it was given when the plugin is unsupported, throws, or returns an invalid config.
 */
const applyPlugin = (
  plugin: any,
  index: number,
  cfg: TinyMcePluginConfig,
  ctx: Readonly<TinyMceConfigContext>,
): TinyMcePluginConfig => {
  if (!isSupportedPlugin(plugin)) {
    logError(
      `${TINYMCE_CONFIG_SLOT_ID}: plugin #${index} ignored; only ${MODIFY_OPERATION} `
      + `on '${TINYMCE_CONFIG_WIDGET_ID}' with a function 'fn' is supported.`,
    );
    return cfg;
  }
  const widget: TinyMceConfigWidget = {
    id: TINYMCE_CONFIG_WIDGET_ID,
    content: { config: copyConfig(cfg), ctx },
  };
  try {
    const next = plugin.fn(widget)?.content?.config;
    if (isConfig(next)) {
      return next;
    }
    logError(`${TINYMCE_CONFIG_SLOT_ID}: plugin #${index} returned an invalid config; ignored.`);
  } catch (error) {
    logError(error);
  }
  return cfg;
};

/**
 * Apply the plugins registered on the TinyMCE config slot, in the order they are listed.
 *
 * This is a config-only slot: nothing is rendered. Each plugin is a standard
 * `PLUGIN_OPERATIONS.Modify` on `'default_contents'`, whose `fn` receives
 * `{ id, content: { config, ctx } }` and returns it with `content.config` changed.
 * A plugin that throws or returns an invalid config is logged and skipped.
 */
export const applyTinyMceConfigTransforms = (
  cfg: TinyMcePluginConfig,
  ctx: TinyMceConfigContext,
): TinyMcePluginConfig => {
  const frozenCtx = Object.freeze({ ...ctx });
  let config = cfg;
  getSlotPlugins().forEach((plugin, index) => {
    config = applyPlugin(plugin, index, config, frozenCtx);
  });
  return config;
};
