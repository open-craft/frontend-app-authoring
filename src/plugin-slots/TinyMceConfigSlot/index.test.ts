import { getConfig } from '@edx/frontend-platform';
import { logError } from '@edx/frontend-platform/logging';
import { PLUGIN_OPERATIONS } from '@openedx/frontend-plugin-framework';

import {
  applyTinyMceConfigTransforms,
  TINYMCE_CONFIG_SLOT_ID,
  TINYMCE_CONFIG_WIDGET_ID,
  TinyMceConfigWidget,
  TinyMcePluginConfig,
} from '.';

jest.mock('@edx/frontend-platform', () => ({
  ...jest.requireActual('@edx/frontend-platform'),
  getConfig: jest.fn(),
}));
jest.mock('@edx/frontend-platform/logging', () => ({
  logError: jest.fn(),
}));

const mockGetConfig = getConfig as jest.Mock;
const mockLogError = logError as jest.Mock;

const makeConfig = (): TinyMcePluginConfig => ({
  plugins: ['link', 'lists'],
  toolbar: [['undo', 'redo'], ['formatSelect']],
  imageToolbar: [['editimagesettings']],
  quickbarsInsertToolbar: false,
  quickbarsSelectionToolbar: false,
  config: { menubar: false },
  setup: [],
  contentStyle: [],
  formats: {},
});

const ctx = { editorType: 'text', enableImageUpload: true, placeholder: 'placeholder' };

const setSlotPlugins = (plugins: any[] | undefined) => {
  mockGetConfig.mockReturnValue(
    plugins === undefined ? {} : { pluginSlots: { [TINYMCE_CONFIG_SLOT_ID]: { keepDefault: true, plugins } } },
  );
};

const modify = (fn: (widget: TinyMceConfigWidget) => any) => ({
  op: PLUGIN_OPERATIONS.Modify,
  widgetId: TINYMCE_CONFIG_WIDGET_ID,
  fn,
});

const addButton = (button: string) => modify((widget) => ({
  ...widget,
  content: {
    ...widget.content,
    config: {
      ...widget.content.config,
      toolbar: [...(widget.content.config.toolbar || []), [button]],
    },
  },
}));

describe('applyTinyMceConfigTransforms', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the config unchanged when no plugin slots are configured', () => {
    setSlotPlugins(undefined);
    const cfg = makeConfig();
    expect(applyTinyMceConfigTransforms(cfg, ctx)).toBe(cfg);
  });

  it('returns the config unchanged when the slot has no plugins', () => {
    setSlotPlugins([]);
    const cfg = makeConfig();
    expect(applyTinyMceConfigTransforms(cfg, ctx)).toBe(cfg);
  });

  it('passes a widget with the config and context to the plugin', () => {
    const fn = jest.fn((widget) => widget);
    setSlotPlugins([modify(fn)]);
    applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(fn).toHaveBeenCalledWith({
      id: TINYMCE_CONFIG_WIDGET_ID,
      content: { config: makeConfig(), ctx },
    });
  });

  it('applies a plugin that returns a new object', () => {
    setSlotPlugins([addButton('styleselect')]);
    const result = applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(result.toolbar).toEqual([['undo', 'redo'], ['formatSelect'], ['styleselect']]);
  });

  it('applies a plugin that changes the config in place', () => {
    setSlotPlugins([modify((widget) => {
      (widget.content.config.toolbar as string[][])[1].push('styleselect');
      // eslint-disable-next-line no-param-reassign -- testing plugins that change the config in place
      widget.content.config.config.style_formats = [{ title: 'Callout' }];
      return widget;
    })]);
    const cfg = makeConfig();
    const result = applyTinyMceConfigTransforms(cfg, ctx);
    expect(result.toolbar).toEqual([['undo', 'redo'], ['formatSelect', 'styleselect']]);
    expect(result.config.style_formats).toEqual([{ title: 'Callout' }]);
    // The original config is left untouched.
    expect(cfg).toEqual(makeConfig());
  });

  it('applies plugins in the order they are listed', () => {
    setSlotPlugins([addButton('first'), addButton('second')]);
    const result = applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(result.toolbar).toEqual([['undo', 'redo'], ['formatSelect'], ['first'], ['second']]);
  });

  it('keeps setup functions and styles from every plugin', () => {
    const setupA = jest.fn();
    const setupB = jest.fn();
    const addSetup = (setup, css) => modify((widget) => {
      widget.content.config.setup.push(setup);
      widget.content.config.contentStyle.push(css);
      return widget;
    });
    setSlotPlugins([addSetup(setupA, '.a{}'), addSetup(setupB, '.b{}')]);
    const result = applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(result.setup).toEqual([setupA, setupB]);
    expect(result.contentStyle).toEqual(['.a{}', '.b{}']);
  });

  it('skips a plugin that throws, without keeping its partial changes', () => {
    const error = new Error('boom');
    setSlotPlugins([
      modify((widget) => {
        (widget.content.config.toolbar as string[][])[0].push('half-done');
        throw error;
      }),
      addButton('after'),
    ]);
    const result = applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(result.toolbar).toEqual([['undo', 'redo'], ['formatSelect'], ['after']]);
    expect(mockLogError).toHaveBeenCalledWith(error);
  });

  it.each([
    ['undefined', () => undefined],
    ['a widget without content', (widget) => ({ id: widget.id })],
    ['an invalid config', (widget) => ({ ...widget, content: { ...widget.content, config: { plugins: 'link' } } })],
  ])('skips a plugin that returns %s', (_, fn) => {
    setSlotPlugins([modify(fn)]);
    const cfg = makeConfig();
    expect(applyTinyMceConfigTransforms(cfg, ctx)).toBe(cfg);
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining('invalid config'));
  });

  it.each([
    ['an Insert operation', { op: PLUGIN_OPERATIONS.Insert, widget: { id: 'x' } }],
    ['a Hide operation', { op: PLUGIN_OPERATIONS.Hide, widgetId: TINYMCE_CONFIG_WIDGET_ID }],
    ['a Wrap operation', { op: PLUGIN_OPERATIONS.Wrap, widgetId: TINYMCE_CONFIG_WIDGET_ID, wrapper: () => null }],
    ['a Modify on another widget', { op: PLUGIN_OPERATIONS.Modify, widgetId: 'other', fn: (w) => w }],
    ['a Modify without fn', { op: PLUGIN_OPERATIONS.Modify, widgetId: TINYMCE_CONFIG_WIDGET_ID }],
  ])('ignores %s', (_, plugin) => {
    setSlotPlugins([plugin, addButton('after')]);
    const result = applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(result.toolbar).toEqual([['undo', 'redo'], ['formatSelect'], ['after']]);
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining('plugin #0 ignored'));
  });

  it('gives plugins a read-only context', () => {
    setSlotPlugins([
      modify((widget) => {
        // eslint-disable-next-line no-param-reassign -- testing that the context cannot be changed
        (widget.content.ctx as any).editorType = 'problem';
        return widget;
      }),
      modify((widget) => {
        // eslint-disable-next-line no-param-reassign -- recording what the next plugin sees
        widget.content.config.config.seenEditorType = widget.content.ctx.editorType;
        return widget;
      }),
    ]);
    const result = applyTinyMceConfigTransforms(makeConfig(), ctx);
    expect(result.config.seenEditorType).toBe('text');
    expect(ctx.editorType).toBe('text');
  });
});
