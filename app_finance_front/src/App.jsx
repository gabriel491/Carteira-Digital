import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login/Login";
import Register from "./pages/Register/Register";
import Dashboard from "./pages/Dashboard/Dashboard";
import "./App.css";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("@FinanceApp:token");
  const userId = localStorage.getItem("@FinanceApp:userId");

  return token && userId ? children : <Navigate to="/" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Quando a URL for http://localhost:5173/ mostra o Login */}
        <Route path="/" element={<Login />} />

        <Route path="/register" element={<Register />} />
        
        {/* Quando a URL for http://localhost:5173/dashboard mostra o Dashboard */}
        <Route
          path="/dashboard"
          element={<ProtectedRoute><Dashboard /></ProtectedRoute>}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
