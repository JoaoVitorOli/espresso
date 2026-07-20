import { TitleBarControls } from './title-bar-controls'

function TitleBar() {
  return (
    <>
      <div
        data-tauri-drag-region
        className="pointer-events-auto absolute inset-x-0 top-0 z-30 h-11"
      />
      <div className="absolute right-3 top-2 z-30">
        <TitleBarControls />
      </div>
    </>
  )
}

export { TitleBar }
