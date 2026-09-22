import { Route, Routes } from "react-router-dom"
import Header from "./components/Header"
import HistoryPage from "./pages/HistoryPage"
import GraphPage from "./pages/GraphPage"

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<GraphPage />} />
        <Route path='/history' element={<HistoryPage />} />
      </Routes>
    </>
  )
}

export default App
