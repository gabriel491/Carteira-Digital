import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import api from "../../services/api";
import { FiLock } from "react-icons/fi";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Preencha todos os campos.");
      return;
    }

    // LIMPEZA: Remove espaços em branco nas pontas e quebras de linha/caracteres ocultos
    const cleanEmail = email.trim().replace(/[\n\r\t]/g, "");
    const cleanPassword = password.trim().replace(/[\n\r\t]/g, "");

    try {
      // Faz o disparo real para a rota de login do backend
      // Agora enviamos as strings 100% limpas para o backend
      const response = await api.post("/auth/login", {
        email: cleanEmail,
        password: cleanPassword,
      });

      // Desestruturamos a resposta para pegar o token e os dados do usuário que o backend retornou
      const { token, user } = response.data;

      // Salva o token e os dados do usuário no LocalStorage do navegador para manter a sessão ativa
      localStorage.setItem("@FinanceApp:token", token);
      localStorage.setItem("@FinanceApp:userId", user.id || user._id); // Dependendo de como o backend retorna o ID, pode ser 'id' ou '_id'
      localStorage.setItem("@FinanceApp:userName", user.firstName);

      navigate("/dashboard");
    } catch (error) {
      console.error("Erro ao fazer login:", error);
      const errorMsg =
        error.response?.data?.message || "Erro ao conectar com o servidor.";
      setError(`Não foi possível entrar. ${errorMsg}`);
    }
  };
  return (
    <div className="login-container">
      <motion.div className="login-card" initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}>
        <h1><FiLock aria-hidden="true" /> Acessar Finanças</h1>
        {error && <p className="form-message form-message--error" role="alert">{error}</p>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <input
              type="email"
              autoComplete="email"
              placeholder="Seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit">Entrar</button>
        </form>

        <p className="auth-redirect">
          Não tem uma conta? <Link to="/register" style={{ color: "#3498db", fontWeight: "bold", textDecoration: "none" }}>Cadastre-se aqui</Link>
        </p>
      </motion.div>
    </div>
  );
}
export default Login;
