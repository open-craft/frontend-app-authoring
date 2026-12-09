import { StrictDict } from '../../utils';
import { buttons, plugins } from '../../data/constants/tinyMCE';
import { applyTinyMceConfigTransforms } from '../../../plugin-slots/TinyMceConfigSlot';

const mapToolbars = toolbars => toolbars.map(toolbar => toolbar.join(' ')).join(' | ');

/**
 * Turn the array-based config (the shape plugins on the TinyMCE config slot work with)
 * into the strings TinyMCE expects.
 */
const serialize = (cfg) => StrictDict({
  plugins: cfg.plugins.join(' '),
  menubar: false,
  toolbar: cfg.toolbar ? mapToolbars(cfg.toolbar) : false,
  imageToolbar: mapToolbars(cfg.imageToolbar),
  quickbarsInsertToolbar: cfg.quickbarsInsertToolbar ? mapToolbars(cfg.quickbarsInsertToolbar) : false,
  quickbarsSelectionToolbar: cfg.quickbarsSelectionToolbar ? mapToolbars(cfg.quickbarsSelectionToolbar) : false,
  config: cfg.config,
  setup: cfg.setup,
  contentStyle: cfg.contentStyle,
  formats: cfg.formats,
});

const pluginConfig = ({ placeholder, editorType, enableImageUpload }) => {
  const image = enableImageUpload ? plugins.image : '';
  const imageTools = enableImageUpload ? plugins.imagetools : '';
  const imageUploadButton = enableImageUpload ? buttons.imageUploadButton : '';
  const editImageSettings = enableImageUpload ? buttons.editImageSettings : '';
  const codePlugin = editorType === 'text' ? plugins.code : '';
  const codeButton = editorType === 'text' ? buttons.code : '';
  const labelButton = editorType === 'question' ? buttons.customLabelButton : '';
  const quickToolbar = editorType === 'expandable' ? plugins.quickbars : '';
  const statusbar = editorType !== 'expandable';
  const toolbar = editorType !== 'expandable';
  const autoresizeBottomMargin = editorType === 'expandable' ? 10 : 50;
  const defaultFormat = (editorType === 'question' || editorType === 'expandable') ? 'div' : 'p';
  const hasStudioHeader = document.querySelector('.studio-header');

  const raw = {
    plugins: [
      plugins.link,
      plugins.lists,
      plugins.codesample,
      plugins.emoticons,
      plugins.table,
      plugins.hr,
      plugins.charmap,
      codePlugin,
      plugins.autoresize,
      image,
      imageTools,
      quickToolbar,
      plugins.a11ychecker,
      plugins.powerpaste,
      plugins.embediframe,
    ],
    toolbar: toolbar ? [
      [buttons.undo, buttons.redo],
      [buttons.formatSelect],
      [labelButton],
      [buttons.bold, buttons.italic, buttons.underline, buttons.foreColor, buttons.backColor],
      [
        buttons.align.left,
        buttons.align.center,
        buttons.align.right,
        buttons.align.justify,
      ],
      [
        buttons.bullist,
        buttons.numlist,
        buttons.outdent,
        buttons.indent,
      ],
      [imageUploadButton, buttons.link, buttons.unlink, buttons.blockQuote, buttons.codeBlock],
      [buttons.table, buttons.emoticons, buttons.charmap, buttons.hr],
      [buttons.removeFormat, codeButton, buttons.a11ycheck, buttons.embediframe],
    ] : false,
    imageToolbar: [
      // [buttons.rotate.left, buttons.rotate.right],
      // [buttons.flip.horiz, buttons.flip.vert],
      [editImageSettings],
    ],
    quickbarsInsertToolbar: toolbar ? false : [
      // To keep from blocking the whole text input field when it's empty, this "insert" toolbar
      // used with ExpandableTextArea is kept as minimal as we can.
      [imageUploadButton, buttons.table],
    ],
    quickbarsSelectionToolbar: toolbar ? false : [
      [buttons.undo, buttons.redo],
      [buttons.formatSelect],
      [buttons.bold, buttons.italic, buttons.underline, buttons.foreColor],
      [
        buttons.align.justify,
        buttons.bullist,
        buttons.numlist,
      ],
      [imageUploadButton, buttons.blockQuote, buttons.codeBlock],
      [buttons.table, buttons.emoticons, buttons.charmap, buttons.removeFormat, buttons.a11ycheck],
    ],
    config: {
      branding: false,
      height: '100%',
      menubar: false,
      toolbar_mode: /** @type {'sliding'} */('sliding'),
      toolbar_sticky: true,
      toolbar_sticky_offset: hasStudioHeader ? 0 : 76,
      relative_urls: true,
      convert_urls: false,
      placeholder,
      statusbar,
      block_formats: 'Header 1=h1;Header 2=h2;Header 3=h3;Header 4=h4;Header 5=h5;Header 6=h6;Div=div;Paragraph=p;Preformatted=pre',
      forced_root_block: defaultFormat,
      powerpaste_allow_local_images: true,
      powerpaste_word_import: 'prompt',
      powerpaste_html_import: 'prompt',
      powerpaste_googledoc_import: 'prompt',
      autoresize_bottom_margin: autoresizeBottomMargin,
    },
    // Lists that plugins add to; editorConfig() combines them with the editor's own values.
    setup: [],
    contentStyle: [],
    formats: {},
  };

  // Let plugins registered on the TinyMCE config slot modify the config.
  const transformed = applyTinyMceConfigTransforms(raw, { editorType, enableImageUpload, placeholder });

  return serialize(transformed);
};

export default pluginConfig;
