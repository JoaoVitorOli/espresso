import {
  BlockquotePlugin,
  BoldPlugin,
  CodePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  HorizontalRulePlugin,
  ItalicPlugin,
  StrikethroughPlugin,
  UnderlinePlugin,
} from '@platejs/basic-nodes/react'
import { FontColorPlugin } from '@platejs/basic-styles/react'
import { CodeBlockPlugin, CodeLinePlugin } from '@platejs/code-block/react'
import { IndentPlugin } from '@platejs/indent/react'
import {
  BulletedListPlugin,
  ListItemContentPlugin,
  ListItemPlugin,
  ListPlugin,
  NumberedListPlugin,
  TodoListPlugin,
} from '@platejs/list-classic/react'
import {
  AudioPlugin,
  FilePlugin,
  ImagePlugin,
  VideoPlugin,
} from '@platejs/media/react'
import { SlashInputPlugin, SlashPlugin } from '@platejs/slash-command/react'
import { TogglePlugin } from '@platejs/toggle/react'
import { KEYS } from 'platejs'
import { createPlatePlugin, ParagraphPlugin } from 'platejs/react'

import { BlockquoteElement } from './nodes/blockquote-node'
import { CodeBlockElement, CodeLineElement } from './nodes/code-block-node'
import { H1Element, H2Element, H3Element } from './nodes/heading-node'
import { HrElement } from './nodes/hr-node'
import { ImageElement } from './nodes/image-node'
import {
  BulletedListElement,
  ListItemContentElement,
  ListItemElement,
  NumberedListElement,
} from './nodes/list-node'
import { AudioElement, FileElement, VideoElement } from './nodes/media-nodes'
import { LinkElement } from './nodes/link-node'
import { PageLinkElement } from './nodes/page-link-node'
import { ParagraphElement } from './nodes/paragraph-node'
import { SlashInputElement } from './nodes/slash-node'
import { TodoListElement } from './nodes/todo-node'
import { renderToggleContentWrapper, ToggleElement } from './nodes/toggle-node'
import { ResetBlockPlugin } from './reset-block-plugin'

const PageLinkPlugin = createPlatePlugin({
  key: 'page_link',
  node: {
    isElement: true,
    isInline: true,
    isVoid: true,
  },
})

const LinkPlugin = createPlatePlugin({
  key: KEYS.a,
  node: {
    isElement: true,
    isInline: true,
  },
})

const editorKit = [
  ParagraphPlugin.withComponent(ParagraphElement),
  H1Plugin.withComponent(H1Element),
  H2Plugin.withComponent(H2Element),
  H3Plugin.withComponent(H3Element),
  BlockquotePlugin.withComponent(BlockquoteElement),
  HorizontalRulePlugin.withComponent(HrElement),
  CodeBlockPlugin.withComponent(CodeBlockElement),
  CodeLinePlugin.withComponent(CodeLineElement),
  ListPlugin,
  BulletedListPlugin.withComponent(BulletedListElement),
  NumberedListPlugin.withComponent(NumberedListElement),
  ListItemPlugin.withComponent(ListItemElement),
  ListItemContentPlugin.withComponent(ListItemContentElement),
  TodoListPlugin.withComponent(TodoListElement),
  TogglePlugin.withComponent(ToggleElement).extend({
    render: { aboveNodes: renderToggleContentWrapper },
  }),
  IndentPlugin.configure({
    inject: {
      targetPlugins: [
        KEYS.p,
        'h1',
        'h2',
        'h3',
        KEYS.blockquote,
        KEYS.toggle,
        KEYS.listTodoClassic,
        KEYS.img,
      ],
    },
  }),
  ImagePlugin.withComponent(ImageElement),
  VideoPlugin.withComponent(VideoElement),
  AudioPlugin.withComponent(AudioElement),
  FilePlugin.withComponent(FileElement),
  PageLinkPlugin.withComponent(PageLinkElement),
  LinkPlugin.withComponent(LinkElement),
  BoldPlugin,
  ItalicPlugin,
  UnderlinePlugin,
  StrikethroughPlugin,
  CodePlugin,
  FontColorPlugin,
  SlashPlugin,
  SlashInputPlugin.withComponent(SlashInputElement),
  ResetBlockPlugin,
]

export { editorKit }
