import { useEffect, useState } from 'react'

type OS = 'windows' | 'linux' | 'macos'

function detectOperatingSystem(): OS {
  const platform = navigator.platform.toLowerCase()
  const userAgent = navigator.userAgent.toLowerCase()

  if (platform.includes('win')) {
    return 'windows'
  } else if (platform.includes('linux') || userAgent.includes('linux')) {
    return 'linux'
  } else if (platform.includes('mac') || userAgent.includes('darwin')) {
    return 'macos'
  }

  return 'linux'
}

function useOperatingSystem(): OS {
  const [operatingSystem, setOperatingSystem] = useState<OS>('linux')

  useEffect(() => {
    setOperatingSystem(detectOperatingSystem())
  }, [])

  return operatingSystem
}

export { useOperatingSystem, type OS }
