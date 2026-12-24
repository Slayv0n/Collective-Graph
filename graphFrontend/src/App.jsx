import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AuthGate from './components/AuthGate/AuthGate.jsx';
import Header from './components/Header/Header.jsx';
import GraphPage from './pages/GraphPage.jsx';

const HistoryPage = lazy(() => import('./pages/HistoryPage.jsx'));
const DepartmentPage = lazy(() => import('./pages/DepartmentPage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));

function App() {
    return (
        <>
            <Header />
            <main>
                <Suspense
                    fallback={(
                        <section className="main-container">
                            <div className="empty-card">Загрузка страницы...</div>
                        </section>
                    )}
                >
                    <Routes>
                        <Route path="/" element={<AuthGate><GraphPage /></AuthGate>} />
                        <Route path="/history" element={<AuthGate><HistoryPage /></AuthGate>} />
                        <Route path="/history/" element={<AuthGate><HistoryPage /></AuthGate>} />
                        <Route path="/department" element={<AuthGate><DepartmentPage /></AuthGate>} />
                        <Route path="/departments" element={<AuthGate><DepartmentPage /></AuthGate>} />
                        <Route path="/departments/" element={<AuthGate><DepartmentPage /></AuthGate>} />
                        <Route path="/account" element={<AuthGate><AccountPage /></AuthGate>} />
                        <Route path="/account/:id" element={<AuthGate><AccountPage /></AuthGate>} />
                        <Route
                            path="*"
                            element={(
                                <section className="main-container">
                                    <div className="empty-card">Страница не найдена</div>
                                </section>
                            )}
                        />
                    </Routes>
                </Suspense>
            </main>
        </>
    );
}

export default App;
