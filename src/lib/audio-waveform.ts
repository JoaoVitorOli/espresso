function computePeaks(channelData: Float32Array, barCount: number): number[] {
  if (barCount <= 0) return []
  if (channelData.length === 0) return new Array(barCount).fill(0)

  const samplesPerBar = Math.max(1, Math.floor(channelData.length / barCount))
  const peaks: number[] = []

  for (let bar = 0; bar < barCount; bar++) {
    const start = bar * samplesPerBar
    const end = bar === barCount - 1 ? channelData.length : start + samplesPerBar
    let max = 0
    for (let i = start; i < end; i++) {
      const abs = Math.abs(channelData[i])
      if (abs > max) max = abs
    }
    peaks.push(max)
  }

  const globalMax = Math.max(...peaks)
  if (globalMax === 0) return peaks

  return peaks.map((peak) => peak / globalMax)
}

async function decodeAudioPeaks(url: string, barCount: number): Promise<number[]> {
  const response = await fetch(url)
  const arrayBuffer = await response.arrayBuffer()
  const audioContext = new AudioContext()

  try {
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
    return computePeaks(audioBuffer.getChannelData(0), barCount)
  } finally {
    void audioContext.close()
  }
}

export { computePeaks, decodeAudioPeaks }
