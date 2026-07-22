import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { motion } from 'motion/react'
import * as LottieReact from 'lottie-react'

// O bundle UMD do lottie-react não interopera direito com o pre-bundling do
// Vite: o "default" acaba virando o módulo inteiro em vez do componente.
const lottieModule = LottieReact.default as unknown as
  | typeof LottieReact.default
  | { default: typeof LottieReact.default }
const Lottie = 'default' in lottieModule ? lottieModule.default : lottieModule

// A ilustração ocupa só uma fatia pequena, deslocada pra baixo, do canvas
// 1000x1000 do arquivo — esses valores recentram e ampliam essa fatia
// (medidos a partir do bounding box real dos pixels visíveis do frame).
const ART_CENTER_X = 0.5
const ART_CENTER_Y = 0.637
const ZOOM = 2.4
const VIEWPORT = 220
const INNER_SIZE = VIEWPORT * ZOOM
const INNER_OFFSET_X = VIEWPORT / 2 - ART_CENTER_X * INNER_SIZE
const INNER_OFFSET_Y = VIEWPORT / 2 - ART_CENTER_Y * INNER_SIZE

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const [animationData, setAnimationData] = useState<object | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/animations/tea-cup-steam-themed.json')
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setAnimationData(data)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      className="flex h-full flex-col items-center justify-center text-center"
    >
      <div className="grid size-[220px] place-content-center place-items-center">
        <motion.div
          className="col-start-1 row-start-1 z-0 grid size-[440px] place-content-center place-items-center"
          initial={{ opacity: 0.1, scale: 0.9 }}
          animate={{ opacity: [0.1, 0.25, 0.1], scale: [0.9, 1.05, 0.9] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        >
          <div className="size-[220px] rounded-full bg-primary blur-2xl" />
        </motion.div>
        {animationData && (
          <div className="relative z-10 col-start-1 row-start-1 size-[220px] overflow-hidden">
            <Lottie
              animationData={animationData}
              loop
              style={{
                position: 'absolute',
                width: INNER_SIZE,
                height: INNER_SIZE,
                left: INNER_OFFSET_X,
                top: INNER_OFFSET_Y,
              }}
              aria-hidden="true"
            />
          </div>
        )}
      </div>
      <h1 className="text-headline-lg text-foreground">Nenhuma página selecionada</h1>
      <p className="mt-2 max-w-[320px] text-body-md text-muted-foreground">
        Escolha uma página na barra lateral ou crie uma nova pra começar a escrever.
      </p>
    </motion.div>
  )
}
