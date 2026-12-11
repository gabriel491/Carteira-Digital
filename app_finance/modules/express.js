require('dotenv').config();
const express = require('express');
const cors = require('cors');
const ExpenseModel = require("../src/models/expenseControl.model");
const UserModel = require("../src/models/user.model");
const { register, login } = require("../src/controller/authController")
const authMiddleware = require("../src/middleware/authMiddleware");

const app = express();
// Libera o acesso ao Frontend
app.use(cors())
app.use(express.json());

// Home
app.get("/home", (req, res) => {
  res.send("<h1>Bem Vindo a Home</h1>");
});

// Rotas de Autenticação
app.post("/auth/register", register);
app.post("/auth/login", login);

// Criar nova despesa
app.post("/expenses", authMiddleware, async (req, res) =>{
    try {
        const { itemName, description, value, date, isPaid, category } = req.body;
        const newExpense = await ExpenseModel.create({
            user: req.userId, itemName, description, value, date, isPaid, category
        });

        res.status(201).json(newExpense)
    } catch (error) {
        res.status(500).send("Erro ao salvar despesa: " + error.message)
    }
})

// Buscar todas as despesas de um usuário específico
app.get("/expenses", authMiddleware, async (req, res) => {
    try {
        const expenses = await ExpenseModel.find({ user: req.userId });

        res.status(200).json(expenses)
    } catch (error) {
        res.status(500).send("Erro ao buscar despesas: " + error.message)
    }
})

// Atualizar uma despesa por ID
// o :id que utilizamos nessa rota é o ID da despesa, não do usuário.
app.patch("/expenses/:id", authMiddleware, async (req, res) => {
    try {
        const updates = {};
        if (typeof req.body.isPaid === "boolean") updates.isPaid = req.body.isPaid;
        if (!Object.keys(updates).length) {
            return res.status(400).json({ message: "Nenhum campo válido para atualizar." });
        }
        const updatedExpense = await ExpenseModel.findOneAndUpdate(
            { _id: req.params.id, user: req.userId }, updates, { new: true, runValidators: true }
        );
        if (!updatedExpense) return res.status(404).json({ message: "Despesa não encontrada." });
        res.status(200).json(updatedExpense);
    } catch (error) {
        res.status(500).send("Erro ao atualizar despesa: " + error.message);
    }
})

// Deletar uma despesa por ID
// o :id que utilizamos nessa rota é o ID da despesa, não do usuário.
app.delete("/expenses/:id", authMiddleware, async (req, res) => {
    try {
        const deletedExpense = await ExpenseModel.findOneAndDelete({ _id: req.params.id, user: req.userId });

        if (!deletedExpense) {
            return res.status(404).send("Despesa não encontrada");
        }

        res.status(200).json(deletedExpense);
    }  catch (error) {
        res.status(500).send("Erro ao deletar despesa: " + error.message);
    }
})


// ########################### Tabela de Usuários ###########################

// Listar todos os usuários
app.get("/users", authMiddleware, async (req, res) => {
  try {
    const users = await UserModel.find({ _id: req.userId }).select("-password");

    res.status(200).json(users);
  } catch (error) {
    return res.status(500).send(error.message)
  }
});

// Listar um usuário por ID
app.get("/users/:id", authMiddleware, async (req, res) => {
  try {
    if (req.params.id !== req.userId) return res.status(403).json({ message: "Acesso negado." });
    const user = await UserModel.findById(req.userId).select("-password");

    return res.status(200).json(user)
  } catch (error) {
    return res.status(500).send(error.message)

  }
})

// Atualizar um usuário por ID
app.patch("/users/:id", authMiddleware, async (req, res) => {
  try {
    if (req.params.id !== req.userId) return res.status(403).json({ message: "Acesso negado." });
    const updates = {};
    for (const key of ["firstName", "lastName", "email"]) {
      if (typeof req.body[key] === "string") updates[key] = req.body[key];
    }
    const user = await UserModel.findByIdAndUpdate(req.userId, updates, {
      new: true, runValidators: true, projection: { password: 0 }
    });

    res.status(200).json(user)
  }catch (error) {
    res.status(500).send(error.message)
  }
})

// Deletar um usuário por ID
app.delete("/users/:id", authMiddleware, async (req, res) => {
  try {
    if (req.params.id !== req.userId) return res.status(403).json({ message: "Acesso negado." });
    const user = await UserModel.findByIdAndDelete(req.userId).select("-password");

    res.status(200).json(user)
  } catch (error) {
    return res.status(500).send(error.message)

  }
})

module.exports = app;
