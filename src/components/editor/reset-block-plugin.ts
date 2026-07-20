import { KEYS } from 'platejs'
import { createPlatePlugin } from 'platejs/react'

const RESETTABLE_TYPES: string[] = [
  'h1',
  'h2',
  'h3',
  KEYS.blockquote,
  KEYS.toggle,
  KEYS.listTodoClassic,
]

const ResetBlockPlugin = createPlatePlugin({ key: 'resetBlock' }).overrideEditor(
  ({ editor, tf: { deleteBackward } }) => ({
    transforms: {
      deleteBackward(unit) {
        const entry = editor.api.block()
        if (
          entry &&
          RESETTABLE_TYPES.includes(entry[0].type as string) &&
          editor.api.isAt({ start: true }) &&
          editor.api.isEmpty(entry[0])
        ) {
          editor.tf.setNodes({ type: KEYS.p })
          return
        }
        deleteBackward(unit)
      },
    },
  }),
)

export { ResetBlockPlugin }
