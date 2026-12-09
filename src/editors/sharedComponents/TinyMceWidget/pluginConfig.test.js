import { getConfig } from '@edx/frontend-platform';
import { PLUGIN_OPERATIONS } from '@openedx/frontend-plugin-framework';

import { TINYMCE_CONFIG_SLOT_ID } from '../../../plugin-slots/TinyMceConfigSlot';
import pluginConfig from './pluginConfig';

jest.mock('@edx/frontend-platform', () => ({
  ...jest.requireActual('@edx/frontend-platform'),
  getConfig: jest.fn(() => ({})),
}));

const TEXT_TOOLBAR = 'undo redo | formatSelect |  | bold italic underline forecolor backcolor'
  + ' | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent'
  + ' | imageuploadbutton link unlink blockquote codeBlock | table emoticons charmap hr'
  + ' | removeformat code-modified a11ycheck embediframe';

const setSlotPlugins = (plugins) => {
  getConfig.mockReturnValue({ pluginSlots: { [TINYMCE_CONFIG_SLOT_ID]: { keepDefault: true, plugins } } });
};

const textArgs = { placeholder: 'placeholder', editorType: 'text', enableImageUpload: true };

describe('pluginConfig', () => {
  beforeEach(() => {
    getConfig.mockReturnValue({});
  });

  describe('without plugins on the TinyMCE config slot', () => {
    it('builds the text editor plugins and toolbar strings', () => {
      const output = pluginConfig(textArgs);
      expect(output.plugins).toEqual(
        'link lists codesample emoticons table hr charmap code autoresize image imagetools  a11ychecker powerpaste embediframe',
      );
      expect(output.toolbar).toEqual(TEXT_TOOLBAR);
      expect(output.imageToolbar).toEqual('editimagesettings');
      expect(output.quickbarsInsertToolbar).toBe(false);
      expect(output.quickbarsSelectionToolbar).toBe(false);
    });

    it('builds the expandable editor quick toolbars and no main toolbar', () => {
      const output = pluginConfig({ ...textArgs, editorType: 'expandable' });
      expect(output.toolbar).toBe(false);
      expect(output.quickbarsInsertToolbar).toEqual('imageuploadbutton table');
      expect(output.quickbarsSelectionToolbar).toEqual(
        'undo redo | formatSelect | bold italic underline forecolor | alignjustify bullist numlist'
        + ' | imageuploadbutton blockquote codeBlock | table emoticons charmap removeformat a11ycheck',
      );
    });

    it('returns empty setup, contentStyle and formats', () => {
      const output = pluginConfig(textArgs);
      expect(output.setup).toEqual([]);
      expect(output.contentStyle).toEqual([]);
      expect(output.formats).toEqual({});
    });
  });

  describe('with plugins on the TinyMCE config slot', () => {
    const setup = jest.fn();
    const addCallout = jest.fn((widget) => {
      const { config: cfg, ctx } = widget.content;
      if (ctx.editorType !== 'text') {
        return widget;
      }
      return {
        ...widget,
        content: {
          ...widget.content,
          config: {
            ...cfg,
            toolbar: cfg.toolbar.map((group) => (group.includes('formatSelect') ? [...group, 'styleselect'] : group)),
            config: { ...cfg.config, style_formats: [{ title: 'Callout', block: 'p', classes: 'text-callout' }] },
            setup: [...cfg.setup, setup],
            contentStyle: [...cfg.contentStyle, ':where(.text-callout){}'],
            formats: { ...cfg.formats, callout: { block: 'p' } },
          },
        },
      };
    });

    beforeEach(() => {
      addCallout.mockClear();
      setSlotPlugins([{ op: PLUGIN_OPERATIONS.Modify, widgetId: 'default_contents', fn: addCallout }]);
    });

    it('passes the editor context to the plugin', () => {
      pluginConfig(textArgs);
      expect(addCallout.mock.calls[0][0].content.ctx).toEqual({
        editorType: 'text', enableImageUpload: true, placeholder: 'placeholder',
      });
    });

    it('serializes the toolbar the plugin changed', () => {
      expect(pluginConfig(textArgs).toolbar).toEqual(
        TEXT_TOOLBAR.replace('formatSelect', 'formatSelect styleselect'),
      );
    });

    it('returns the plugin config, setup, contentStyle and formats', () => {
      const output = pluginConfig(textArgs);
      expect(output.config.style_formats).toEqual([{ title: 'Callout', block: 'p', classes: 'text-callout' }]);
      expect(output.setup).toEqual([setup]);
      expect(output.contentStyle).toEqual([':where(.text-callout){}']);
      expect(output.formats).toEqual({ callout: { block: 'p' } });
    });

    it('leaves editors the plugin does not target unchanged', () => {
      const output = pluginConfig({ ...textArgs, editorType: 'question' });
      expect(output.toolbar).not.toContain('styleselect');
      expect(output.config.style_formats).toBeUndefined();
      expect(output.setup).toEqual([]);
    });
  });
});
