import { Route, Routes } from "react-router-dom"
import Header from "./components/Header/Header.jsx"
import GraphPage from "./pages/GraphPage"
import HistoryPage from "./pages/HistoryPage"
import DepartmentPage from "./pages/DepartmentPage.jsx";
import AccountPage from "./pages/AccountPage.jsx";

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<GraphPage />} />
        <Route path='/history' element={<HistoryPage />} />
        <Route path='/department' element={<DepartmentPage />} />
        <Route path='/account/:id' element={<AccountPage />} />
      </Routes>
    </>
  )
}

export default App
