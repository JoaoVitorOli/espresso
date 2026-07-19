export type MockPageIcon =
  | 'folder'
  | 'gamepad'
  | 'globe'
  | 'file-text'
  | 'code'
  | 'server'
  | 'smartphone'

export type MockPageNode = {
  id: string
  title: string
  icon: MockPageIcon
  children?: MockPageNode[]
}

export const mockPageTree: MockPageNode[] = [
  {
    id: 'projetos',
    title: 'Projetos',
    icon: 'folder',
    children: [
      { id: 'mmorpg', title: 'MMORPG', icon: 'gamepad' },
      {
        id: 'websites',
        title: 'Websites',
        icon: 'globe',
        children: [
          {
            id: 'docs',
            title: 'Docs',
            icon: 'file-text',
            children: [
              { id: 'react', title: 'React', icon: 'code' },
              { id: 'node', title: 'Node', icon: 'server' },
              { id: 'react-native', title: 'React Native', icon: 'smartphone' },
            ],
          },
        ],
      },
    ],
  },
]
