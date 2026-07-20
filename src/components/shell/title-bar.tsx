import { TitleBarControls } from './title-bar-controls'

function TitleBar() {
  return (
    <>
      <div
        data-tauri-drag-region
        className="pointer-events-auto absolute inset-x-0 top-0 z-10 h-4"
      />
      <div className="absolute right-3 top-1.5 z-20">
        <TitleBarControls />
      </div>
    </>
  )
}

export { TitleBar }
