import { useState, useEffect, useCallback } from "react";
import api from "../../services/api";
import "./Dashboard.css";
import { useNavigate } from "react-router-dom";

function Dashboard() {
const navigate = useNavigate();
const [error, setError] = useState("");
const [success, setSuccess] = useState("");

  const [expenses, setExpenses] = useState([]);
  // Pega dinamicamente o ID do usuário que acabou de fazer login!
  const userId = localStorage.getItem("@FinanceApp:userId");
  const userName = localStorage.getItem("@FinanceApp:userName");
  const formatCurrency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  useEffect(() => {
    if (!localStorage.getItem("@FinanceApp:token") || !userId) navigate("/", { replace: true });
  }, [navigate, userId]);

  // Estados para capturar os dados do formulário
  const [itemName, setItemName] = useState("");
  const [value, setValue] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  // Função para buscar despesas
  const fetchExpenses = useCallback(async () => {
    if (!userId || !localStorage.getItem("@FinanceApp:token")) return;
    try {
      const response = await api.get("/expenses");
      setExpenses(response.data);
    } catch (error) {
      console.error("Erro ao buscar despesas do backend:", error);
    }
  }, [userId]);

  useEffect(() => {
    const loadData = async () => {
      await fetchExpenses();
    };
    loadData();
  }, [fetchExpenses]);

  // Função para enviar a nova despesa ao Backend
  const handleSubmit = async (e) => {
    e.preventDefault(); // Evita que a página recarregue ao enviar o formulário
    setError("");
    setSuccess("");

    if (!itemName || !value || !category) {
      setError("Preencha item, valor e categoria.");
      return;
    }

    try {
      // Monta o objeto exatamente como o seu expenseSchema espera
      const newExpenseData = {
        user: userId,
        itemName,
        value: Number(value),
        category,
        description,
      };

      // Faz o disparo POST para a rota que testamos no Insomnia
      await api.post("/expenses", newExpenseData);

      // Limpa os campos do formulário após o sucesso
      setItemName("");
      setValue("");
      setCategory("");
      setDescription("");

      // Atualiza a lista na tela chamando o GET novamente
      await fetchExpenses();
      setSuccess("Despesa cadastrada com sucesso.");
    } catch (error) {
      console.error("Erro ao cadastrar despesa:", error);
      setError(error.response?.data?.message || "Não foi possível cadastrar a despesa.");
    }
  };

  // Função para deletar uma despesa
  const handleDelete = async (expenseId) => {
    // Uma confirmação nativa do navegador para o usuário não deletar sem querer
    const confirmDelete = window.confirm(
      "Tem certeza que deseja excluir esta despesa?.",
    );
    if (!confirmDelete) return;
    setError("");
    setSuccess("");

    try {
      // Faz o disparo DELETE para a rota do backend
      await api.delete(`/expenses/${expenseId}`);

      // chamamos o GET novamente para atualizar a lista na tela
      await fetchExpenses();
      setSuccess("Despesa excluída com sucesso.");
    } catch (error) {
      console.log("Erro ao deletar despesa: ", error);
      setError("Não foi possível excluir a despesa.");
    }
  };

  // Função para Atualizar o status de pagamento da despesa
  const handleTogglePaid = async (expenseId, currentStatus) => {
    setError("");
    setSuccess("");
    try {
      // inverter o status atual
      const upadateStatus = { isPaid: !currentStatus };

      // Faz o disparo PATCH para a rota do backend
      await api.patch(`/expenses/${expenseId}`, upadateStatus);

      // chamamos o GET novamente para atualizar a lista na tela
      await fetchExpenses();
      setSuccess("Status da despesa atualizado.");
    } catch (error) {
      console.log("Erro ao atualizar status da despesa: ", error);
      setError("Não foi possível atualizar o status de pagamento.");
    }
  };
  // Função de Logout: Limpa o LocalStorage e redireciona para a página de login
  const handleLogout = () => {
    localStorage.clear(); // Apaga o token e os IDs salvos
    navigate("/"); // Redireciona para a página de login
  };

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">Meu painel de despesas</h1>
      {error && <p className="dashboard-message dashboard-message--error" role="alert">{error}</p>}
      {success && <p className="dashboard-message dashboard-message--success" role="status">{success}</p>}

      <div style={{ textAlign: "center", marginBottom: "20px" }}>
        <button
          onClick={handleLogout}
          className="delete-btn"
          style={{ width: "auto" }}
        >
          🚪 Sair do Sistema
        </button>

      </div>
      <div className="dashboard-grid">
        {/* Formulário */}
        <form onSubmit={handleSubmit} className="expense-form">
          <h2>Nova Despesa</h2>
          <div className="form-group">
            <input
              type="text"
              placeholder="Nome do Item (Ex: Netflix) *"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <input
              type="number"
              step="0.01"
              placeholder="Valor (R$) *"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <div className="form-group">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Selecione uma Categoria *</option>
              <option value="Lazer">Lazer</option>
              <option value="Alimentação">Alimentação</option>
              <option value="Transporte">Transporte</option>
              <option value="Saúde">Saúde</option>
              <option value="Outros">Outros</option>
            </select>
          </div>
          <div className="form-group">
            <textarea
              placeholder="Descrição (Opcional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button type="submit">Adicionar Despesa</button>
        </form>

        {/* Listagem */}
        <div className="expense-list">
          <h2 className="dashboard-title">Dashboard de {userName}:</h2>
          {expenses.length === 0 ? (
            <p>Nenhuma despesa encontrada para este usuário.</p>
          ) : (
            <ul>
              {expenses.map((expense) => (
                <li key={expense._id} className="expense-item">
                  <div>
                    <p className="expense-name">
                      <strong>{expense.itemName}</strong> - R${" "}
                      {formatCurrency.format(Number(expense.value) || 0)}
                    </p>
                    <div>
                      <span className="category-tag">
                        🏷️ {expense.category}
                      </span>
                    </div>
                    {expense.description && (
                      <p className="desc">{expense.description}</p>
                    )}
                  </div>

                  <span className={expense.isPaid ? "paid" : "pending"}>
                    {expense.isPaid ? "✅ Paga" : "⏳ Pendente"}
                  </span>

                  <div className="expense-actions">
                    <button
                      className="status-btn"
                      onClick={() =>
                        handleTogglePaid(expense._id, expense.isPaid)
                      }
                    >
                      {expense.isPaid ? "↩️ Desmarcar" : "💰 Marcar como Paga"}
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(expense._id)}
                    >
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
export default Dashboard;
