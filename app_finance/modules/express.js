require('dotenv').config();
const express = require('express');
const cors = require('cors');
const ExpenseModel = require("../src/models/expenseControl.model");
const UserModel = require("../src/models/user.model");
const SharedPlan = require("../src/models/sharedPlan.model");
const Income = require("../src/models/income.model");
const { register, login } = require("../src/controller/authController")
const authMiddleware = require("../src/middleware/authMiddleware");
const connectToDatabase = require("../src/database/connect");

const app = express();
// Libera o acesso ao Frontend
app.use(cors())
app.use(express.json());

// Home
app.get("/home", (req, res) => {
  res.send("<h1>Bem Vindo a Home</h1>");
});

app.use(async (_req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch {
    res.status(503).json({ message: "Banco de dados indisponível." });
  }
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
        for (const key of ["itemName", "description", "category"]) {
            if (typeof req.body[key] === "string") updates[key] = req.body[key];
        }
        if (Number.isFinite(Number(req.body.value)) && req.body.value !== "") updates.value = Number(req.body.value);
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

app.get("/incomes", authMiddleware, async (req, res) => {
  try { res.json(await Income.find({ user: req.userId }).sort({ date: -1 })); }
  catch { res.status(500).json({ message: "Erro ao buscar receitas." }); }
});

app.post("/incomes", authMiddleware, async (req, res) => {
  try {
    const { name, description, category, value, date, recurrence, status } = req.body;
    if (!name?.trim() || !category || !Number.isFinite(Number(value)) || Number(value) <= 0 || !date || !["none", "monthly", "yearly"].includes(recurrence || "none")) return res.status(400).json({ message: "Confira os dados da receita." });
    res.status(201).json(await Income.create({ user: req.userId, name, description, category, value: Number(value), date, recurrence: recurrence || "none", status: status || "received" }));
  } catch { res.status(400).json({ message: "Não foi possível cadastrar a receita." }); }
});

app.patch("/incomes/:id", authMiddleware, async (req, res) => {
  try {
    const updates = {};
    for (const key of ["name", "description", "category", "date", "recurrence", "status"]) if (typeof req.body[key] === "string") updates[key] = req.body[key];
    if (req.body.value !== undefined && Number.isFinite(Number(req.body.value)) && Number(req.body.value) > 0) updates.value = Number(req.body.value);
    const income = await Income.findOneAndUpdate({ _id: req.params.id, user: req.userId }, updates, { new: true, runValidators: true });
    if (!income) return res.status(404).json({ message: "Receita não encontrada." });
    res.json(income);
  } catch { res.status(400).json({ message: "Não foi possível atualizar a receita." }); }
});

app.patch("/incomes/:id/occurrences/:month", authMiddleware, async (req, res) => {
  try {
    const { month } = req.params;
    const { status } = req.body;
    if (!/^\d{4}-\d{2}$/.test(month) || !["received", "pending"].includes(status)) return res.status(400).json({ message: "Competência ou status inválido." });
    const income = await Income.findOne({ _id: req.params.id, user: req.userId });
    if (!income || income.recurrence === "none") return res.status(404).json({ message: "Regra recorrente não encontrada." });
    const occurrence = income.occurrences.find((item) => item.month === month);
    if (occurrence) { occurrence.status = status; occurrence.receivedAt = status === "received" ? new Date() : undefined; }
    else income.occurrences.push({ month, status, receivedAt: status === "received" ? new Date() : undefined });
    await income.save();
    res.json(income);
  } catch { res.status(500).json({ message: "Não foi possível atualizar este ciclo." }); }
});

app.delete("/incomes/:id", authMiddleware, async (req, res) => {
  try {
    const income = await Income.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!income) return res.status(404).json({ message: "Receita não encontrada." });
    res.status(204).end();
  } catch { res.status(500).json({ message: "Não foi possível excluir a receita." }); }
});

// Planos compartilhados e pagamentos mensais
app.get("/shared-plans", authMiddleware, async (req, res) => {
    try {
        const plans = await SharedPlan.find({ owner: req.userId }).sort({ createdAt: -1 });
        res.json(plans);
    } catch (error) {
        res.status(500).json({ message: "Erro ao buscar planos." });
    }
});

app.post("/shared-plans", authMiddleware, async (req, res) => {
    try {
        const { name, pricePerPerson, dueDay, participants } = req.body;
        const cleanParticipants = [...new Set((Array.isArray(participants) ? participants : [])
            .map((name) => String(name).trim()).filter(Boolean))];
        if (!name?.trim() || !Number.isFinite(Number(pricePerPerson)) || Number(pricePerPerson) <= 0 ||
            !Number.isInteger(Number(dueDay)) || dueDay < 1 || dueDay > 31 || !cleanParticipants.length) {
            return res.status(400).json({ message: "Informe plano, valor, vencimento e ao menos um participante." });
        }
        const plan = await SharedPlan.create({
            owner: req.userId, name: name.trim(), pricePerPerson: Number(pricePerPerson),
            dueDay: Number(dueDay), participants: cleanParticipants.map((name) => ({ name })),
        });
        res.status(201).json(plan);
    } catch (error) {
        res.status(500).json({ message: "Erro ao cadastrar plano." });
    }
});

app.delete("/shared-plans/:planId", authMiddleware, async (req, res) => {
    try {
        const plan = await SharedPlan.findOneAndDelete({ _id: req.params.planId, owner: req.userId });
        if (!plan) return res.status(404).json({ message: "Plano não encontrado." });
        res.status(204).end();
    } catch (error) {
        res.status(500).json({ message: "Erro ao excluir plano." });
    }
});

app.patch("/shared-plans/:planId/participants/:participantId/payment", authMiddleware, async (req, res) => {
    try {
        const { month, paid } = req.body;
        if (!/^\d{4}-\d{2}$/.test(month || "") || typeof paid !== "boolean") {
            return res.status(400).json({ message: "Mês ou status de pagamento inválido." });
        }
        const plan = await SharedPlan.findOne({ _id: req.params.planId, owner: req.userId });
        if (!plan) return res.status(404).json({ message: "Plano não encontrado." });
        const participant = plan.participants.id(req.params.participantId);
        if (!participant) return res.status(404).json({ message: "Participante não encontrado." });
        let payment = participant.payments.find((item) => item.month === month);
        if (!payment) {
            participant.payments.push({ month, paid, paidAt: paid ? new Date() : undefined });
        } else {
            payment.paid = paid;
            payment.paidAt = paid ? new Date() : undefined;
        }
        await plan.save();
        res.json(plan);
    } catch (error) {
        res.status(500).json({ message: "Erro ao atualizar pagamento." });
    }
});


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
