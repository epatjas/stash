import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Home from './pages/Home'
import MapPage from './pages/Map'
import AddStuff from './pages/AddStuff'
import MyStuff from './pages/MyStuff'
import Chat from './pages/Chat'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/add-stuff" element={<AddStuff />} />
            <Route path="/my-stuff" element={<MyStuff />} />
            <Route path="/chat/:itemId/:userId" element={<Chat />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}
