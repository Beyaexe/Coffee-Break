import { useState } from 'react'
import './App.css'
import AudioManager from './components/Scene/AudioManager'
import Experience from './components/Scene/Experience'

export default function App() {
  const [sceneReady, setSceneReady] = useState(false)

  return (
    <main className="app">
      <AudioManager ready={sceneReady} />
      <Experience onReady={setSceneReady} />
    </main>
  )
}
