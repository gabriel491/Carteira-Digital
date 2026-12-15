import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import gsap from "gsap";
import { FiAlertCircle, FiBell, FiBarChart2, FiCalendar, FiCheck, FiCheckCircle, FiChevronDown, FiChevronUp, FiClock, FiCreditCard, FiEdit2, FiFilter, FiFilm, FiGrid, FiHeart, FiHome, FiLogOut, FiMenu, FiPlus, FiSave, FiSearch, FiShoppingCart, FiTag, FiTrash2, FiTruck, FiUser, FiUsers, FiWifi, FiX } from "react-icons/fi";
import { siAppletv, siHbomax, siNetflix, siParamountplus, siSpotify } from "simple-icons";
import api from "../../services/api";
const ReportCharts = lazy(() => import("./ReportCharts"));
const Sparkline = lazy(() => import("./ReportCharts").then(({ Sparkline: Component }) => ({ default: Component })));
import "./Dashboard.css";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const sections = ["Visão geral", "Relatórios", "Planos compartilhados", "Minha conta"];
const categories = ["Assinaturas", "Moradia", "Alimentação", "Transporte", "Serviços", "Saúde", "Lazer", "Outros"];
const brandIcons = [
  { match: /netflix/, icon: siNetflix, color: "#e50914" },
  { match: /prime|amazon/, wordmark: ["prime", "video"], color: "#42b5e8" },
  { match: /disney/, wordmark: ["Disney", "+"], color: "#f2f4e9" },
  { match: /hbo|max/, icon: siHbomax, color: "#a991ff" },
  { match: /globoplay|globo/, wordmark: ["globoplay"], color: "#f14b8f" },
  { match: /apple|tv\+?/, icon: siAppletv, color: "#f2f4e9" },
  { match: /paramount/, icon: siParamountplus, color: "#4aa8ff" },
  { match: /spotify/, icon: siSpotify, color: "#1ed760" },
];

function getBrand(name = "") {
  return brandIcons.find((brand) => brand.match.test(name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()));
}

function BrandMark({ name }) {
  const brand = getBrand(name);
  if (!brand) return <CategoryIcon category={"Assinaturas"} />;
  return <span className={`brand-mark-content ${brand.wordmark ? "brand-wordmark" : ""}`} style={{ color: brand.color }}>
    {brand.icon && <svg className="brand-icon" viewBox="0 0 24 24" role="img" aria-label={name}><path fill="currentColor" d={brand.icon.path} /></svg>}
    {brand.wordmark && <span>{brand.wordmark.map((part) => <span key={part}>{part}</span>)}</span>}
    {brand.suffix && <span className="brand-suffix">{brand.suffix}</span>}
  </span>;
}

function CategoryIcon({ category }) {
  const Icon = ({ Moradia: FiHome, "Alimentação": FiShoppingCart, Transporte: FiTruck, Serviços: FiWifi, Saúde: FiHeart, Lazer: FiFilm, Assinaturas: FiCreditCard, Outros: FiGrid })[category] || FiTag;
  return <Icon aria-hidden="true" />;
}

function ExpenseMark({ category, name, className }) {
  return <span className={`${className} ${category === "Assinaturas" && getBrand(name) ? "brand-logo-mark" : ""}`} aria-hidden="true">
    {category === "Assinaturas" ? <BrandMark name={name} /> : <CategoryIcon category={category} />}
  </span>;
}

function MoneyCount({ value }) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const formatted = useTransform(count, (current) => money.format(current));
  const target = Number(value) || 0;

  useEffect(() => {
    if (reduceMotion) {
      count.set(target);
      return undefined;
    }
    const controls = animate(count, target, { duration: 1.35, ease: "easeOut" });
    return () => controls.stop();
  }, [count, reduceMotion, target]);

  return <motion.span>{formatted}</motion.span>;
}

function ExpenseRows({ items, onToggle, onEdit, onDelete }) {
  if (!items.length) return <p className="empty-state">Nenhuma despesa nesta lista.</p>;
  return items.map((expense, index) => <motion.article layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, delay: Math.min(index * 0.035, 0.18) }} className="expense-row" key={expense._id}>
    <ExpenseMark className="expense-symbol" category={expense.category} name={expense.itemName} />
    <div className="expense-details"><strong>{expense.itemName}</strong><span>{expense.category}{expense.description ? ` · ${expense.description}` : ""}</span></div>
    <strong className="expense-amount"><MoneyCount value={expense.value} /></strong>
    <button type="button" className={`status-pill ${expense.isPaid ? "is-paid" : "is-pending"}`} onClick={() => onToggle(expense)}>{expense.isPaid ? <FiCheckCircle aria-hidden="true" /> : <FiClock aria-hidden="true" />} {expense.isPaid ? "Paga" : "Pendente"}</button>
    <div className="row-actions"><button title="Editar despesa" aria-label="Editar despesa" onClick={() => onEdit(expense)}><FiEdit2 /></button><button title="Excluir despesa" aria-label="Excluir despesa" onClick={() => onDelete(expense._id)}><FiTrash2 /></button></div>
  </motion.article>);
}

function Dashboard() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [profile, setProfile] = useState(null);
  const [plans, setPlans] = useState([]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [planModal, setPlanModal] = useState(false);
  const [expenseModal, setExpenseModal] = useState(false);
  const [reminderHidden, setReminderHidden] = useState(false);
  const [deleteMode, setDeleteMode] = useState(false);
  const [planForm, setPlanForm] = useState({ name: "", pricePerPerson: "", dueDay: "", participants: "" });
  const [planError, setPlanError] = useState("");
  const monthInputRef = useRef(null);
  const categoryPickerRef = useRef(null);
  const expenseFormCategoryRef = useRef(null);
  const expenseSortRef = useRef(null);
  const shellRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState("Visão geral");
  const [filter, setFilter] = useState("Todas");
  const [expenseMonth, setExpenseMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [expenseQuery, setExpenseQuery] = useState("");
  const [categoryFilters, setCategoryFilters] = useState([]);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [expenseFormCategoryOpen, setExpenseFormCategoryOpen] = useState(false);
  const [expenseStatus, setExpenseStatus] = useState("Todas");
  const [minExpense, setMinExpense] = useState("");
  const [maxExpense, setMaxExpense] = useState("");
  const [expenseSort, setExpenseSort] = useState("newest");
  const [expenseSortOpen, setExpenseSortOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [form, setForm] = useState({ itemName: "", value: "", category: "", description: "" });
  const [editing, setEditing] = useState(null);
  const userId = localStorage.getItem("@FinanceApp:userId");
  const userName = profile?.firstName || localStorage.getItem("@FinanceApp:userName") || "Pessoa";

  useLayoutEffect(() => {
    if (reduceMotion || !shellRef.current) return undefined;
    const context = gsap.context(() => {
      gsap.fromTo(".sidebar", { opacity: 0 }, { opacity: 1, duration: 0.65, ease: "power2.out" });
      gsap.fromTo(".main-panel", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.08, ease: "power2.out" });
    }, shellRef);
    return () => context.revert();
  }, [reduceMotion]);

  useEffect(() => {
    if (!notice.text) return undefined;
    const timer = window.setTimeout(() => setNotice({ type: "", text: "" }), 10000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!categoryPickerOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!categoryPickerRef.current?.contains(event.target)) setCategoryPickerOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setCategoryPickerOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [categoryPickerOpen]);

  useEffect(() => {
    if (!expenseFormCategoryOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!expenseFormCategoryRef.current?.contains(event.target)) setExpenseFormCategoryOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setExpenseFormCategoryOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expenseFormCategoryOpen]);

  useEffect(() => {
    if (!expenseSortOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!expenseSortRef.current?.contains(event.target)) setExpenseSortOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setExpenseSortOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expenseSortOpen]);

  const fetchExpenses = useCallback(async () => {
    try {
      const { data } = await api.get("/expenses");
      setExpenses(data);
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Não foi possível carregar as despesas." });
    }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("@FinanceApp:token") || !userId) {
      navigate("/", { replace: true });
      return;
    }
    let active = true;
    api.get("/expenses").then(({ data }) => { if (active) setExpenses(data); }).catch((error) => {
      if (active) setNotice({ type: "error", text: error.response?.data?.message || "Não foi possível carregar as despesas." });
    });
    api.get(`/users/${userId}`).then(({ data }) => { if (active) setProfile(data); }).catch(() => {
      if (active) setProfile(null);
    });
    api.get("/shared-plans").then(({ data }) => { if (active) setPlans(data); }).catch(() => {});
    return () => { active = false; };
  }, [navigate, userId]);

  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
  const planSummary = plans.reduce((summary, plan) => {
    summary.total += plan.pricePerPerson * plan.participants.length;
    plan.participants.forEach((participant) => {
      const payment = participant.payments.find((item) => item.month === month);
      if (payment?.paid) summary.received += plan.pricePerPerson;
    });
    return summary;
  }, { total: 0, received: 0 });
  const nextReminder = plans.map((plan) => ({ ...plan, reminderDate: new Date(`${month}-01T00:00:00Z`) }))
    .filter((plan) => plan.participants.some((participant) => !participant.payments.some((payment) => payment.month === month && payment.paid)))
    .sort((a, b) => a.dueDay - b.dueDay)[0];

  const createPlan = async (event) => {
    event.preventDefault();
    const participants = [...new Set(planForm.participants.split(/[\n,;]/).map((name) => name.trim()).filter(Boolean))];
    if (!planForm.name.trim() || !planForm.pricePerPerson || !planForm.dueDay || participants.length === 0) {
      setPlanError("Preencha todos os campos e informe ao menos uma pessoa.");
      return;
    }
    try {
      const { data } = await api.post("/shared-plans", {
        name: planForm.name, pricePerPerson: Number(String(planForm.pricePerPerson).replace(",", ".")),
        dueDay: Number(planForm.dueDay), participants,
      });
      setPlans((current) => [data, ...current]);
      setPlanForm({ name: "", pricePerPerson: "", dueDay: "", participants: "" });
      setPlanModal(false);
      setPlanError("");
      setNotice({ type: "success", text: "Assinatura cadastrada." });
    } catch (error) {
      setPlanError(error.response?.data?.message || "Não foi possível cadastrar a assinatura.");
    }
  };

  const setParticipantPaid = async (plan, participant) => {
    const currentPaid = participant.payments.some((payment) => payment.month === month && payment.paid);
    try {
      const { data } = await api.patch(`/shared-plans/${plan._id}/participants/${participant._id}/payment`, { month, paid: !currentPaid });
      setPlans((current) => current.map((item) => item._id === data._id ? data : item));
    } catch {
      setNotice({ type: "error", text: "Não foi possível atualizar o pagamento." });
    }
  };

  const deletePlan = async (plan) => {
    if (!window.confirm(`Excluir a assinatura ${plan.name} e seu histórico de pagamentos?`)) return;
    try {
      await api.delete(`/shared-plans/${plan._id}`);
      setPlans((current) => current.filter((item) => item._id !== plan._id));
      setNotice({ type: "success", text: `${plan.name} foi excluído.` });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Não foi possível excluir a assinatura." });
    }
  };

  const totals = useMemo(() => expenses.reduce((sum, expense) => {
    sum.total += Number(expense.value) || 0;
    sum[expense.isPaid ? "paid" : "pending"] += Number(expense.value) || 0;
    return sum;
  }, { total: 0, paid: 0, pending: 0 }), [expenses]);
  const paidPercent = totals.total ? Math.round((totals.paid / totals.total) * 100) : 0;
  const visibleExpenses = expenses.filter((expense) => filter === "Todas" || (filter === "Pagas" ? expense.isPaid : !expense.isPaid));
  const monthExpenses = expenses.filter((expense) => String(expense.date || "").slice(0, 7) === expenseMonth);
  const expenseMonthTotals = monthExpenses.reduce((sum, expense) => {
    const value = Number(expense.value) || 0;
    sum.total += value;
    sum[expense.isPaid ? "paid" : "pending"] += value;
    return sum;
  }, { total: 0, paid: 0, pending: 0 });
  const categoryColors = ["#8be34b", "#f1bd17", "#38bdf8", "#a78bfa", "#fb7185", "#2dd4bf", "#fb923c", "#a3a3a3"];
  const categoryChartData = categories.map((category, index) => ({
    name: category,
    value: monthExpenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + (Number(expense.value) || 0), 0),
    color: categoryColors[index],
  })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value);
  const monthlyChartData = Array.from({ length: 6 }, (_, index) => {
    const [year, monthNumber] = expenseMonth.split("-").map(Number);
    const date = new Date(Date.UTC(year, monthNumber - 6 + index, 1));
    const key = date.toISOString().slice(0, 7);
    return {
      month: new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(date).replace(".", ""),
      total: expenses.filter((expense) => String(expense.date || "").slice(0, 7) === key).reduce((sum, expense) => sum + (Number(expense.value) || 0), 0),
    };
  });
  const planGrowthData = Array.from({ length: 6 }, (_, index) => {
    const [year, monthNumber] = month.split("-").map(Number);
    const date = new Date(Date.UTC(year, monthNumber - 6 + index, 1));
    const key = date.toISOString().slice(0, 7);
    return { value: plans.filter((plan) => String(plan.createdAt || "").slice(0, 7) <= key).length };
  });
  const expenseRows = monthExpenses.filter((expense) => {
    const query = expenseQuery.trim().toLocaleLowerCase("pt-BR");
    const text = `${expense.itemName} ${expense.category} ${expense.description || ""} ${expense.value}`.toLocaleLowerCase("pt-BR");
    return (!query || text.includes(query)) &&
      (!categoryFilters.length || categoryFilters.includes(expense.category)) &&
      (expenseStatus === "Todas" || (expenseStatus === "Pagas" ? expense.isPaid : !expense.isPaid)) &&
      (minExpense === "" || Number(expense.value) >= Number(minExpense)) &&
      (maxExpense === "" || Number(expense.value) <= Number(maxExpense));
  }).sort((a, b) => expenseSort === "oldest"
    ? new Date(a.date) - new Date(b.date)
    : expenseSort === "lowest" ? Number(a.value) - Number(b.value)
      : expenseSort === "highest" ? Number(b.value) - Number(a.value)
        : new Date(b.date) - new Date(a.date));

  const clearForm = () => {
    setForm({ itemName: "", value: "", category: "", description: "" });
    setEditing(null);
  };

  const saveExpense = async (event) => {
    event.preventDefault();
    setNotice({ type: "", text: "" });
    const amount = Number(String(form.value).replace(",", "."));
    const errors = {
      itemName: !form.itemName.trim() ? "Informe o nome da despesa." : "",
      value: !Number.isFinite(amount) || amount <= 0 ? "Informe um valor maior que zero." : "",
      category: !form.category ? "Selecione uma categoria." : "",
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }
    try {
      const payload = { ...form, value: amount };
      if (editing) {
        await api.patch(`/expenses/${editing}`, payload);
        setNotice({ type: "success", text: "Despesa atualizada." });
      } else {
        await api.post("/expenses", payload);
        setNotice({ type: "success", text: "Despesa adicionada." });
      }
      clearForm();
      setExpenseModal(false);
      await fetchExpenses();
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Não foi possível salvar a despesa." });
    }
  };

  const togglePaid = async (expense) => {
    try {
      await api.patch(`/expenses/${expense._id}`, { isPaid: !expense.isPaid });
      setExpenses((current) => current.map((item) => item._id === expense._id ? { ...item, isPaid: !expense.isPaid } : item));
      setNotice({ type: "success", text: `Despesa marcada como ${expense.isPaid ? "pendente" : "paga"}.` });
    } catch {
      setNotice({ type: "error", text: "Não foi possível atualizar o status." });
    }
  };

  const deleteExpense = async (id) => {
    if (!window.confirm("Excluir esta despesa?")) return;
    try {
      await api.delete(`/expenses/${id}`);
      setNotice({ type: "success", text: "Despesa excluída." });
      await fetchExpenses();
    } catch {
      setNotice({ type: "error", text: "Não foi possível excluir a despesa." });
    }
  };

  const startEdit = (expense) => {
    setEditing(expense._id);
    setForm({ itemName: expense.itemName, value: String(expense.value), category: expense.category, description: expense.description || "" });
    setActive("Relatórios");
    setExpenseModal(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const logout = () => {
    ["@FinanceApp:token", "@FinanceApp:userId", "@FinanceApp:userName"].forEach((key) => localStorage.removeItem(key));
    navigate("/", { replace: true });
  };

  return <div className="finance-shell" ref={shellRef}>
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <a className="brand-mark" href="#inicio" onClick={(e) => { e.preventDefault(); setActive("Visão geral"); }}>cd<span>_</span></a>
      <nav className="side-nav" aria-label="Navegação principal">{sections.map((section, index) => <button key={section} className={active === section ? "nav-item active" : "nav-item"} onClick={() => { setActive(section); setMenuOpen(false); }}><span className="nav-icon">{[<FiHome />, <FiBarChart2 />, <FiUsers />, <FiUser />][index]}</span>{section}</button>)}</nav>
      <button className="logout-button" onClick={logout}><FiLogOut />Sair</button>
    </aside>
    {menuOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
    <main className="main-panel">
      <header className="topbar"><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}>{menuOpen ? <FiX /> : <FiMenu />}</button><div className="welcome"><p>Carteira Digital</p><h1>{active === "Visão geral" ? `Bom dia, ${userName}!` : active === "Relatórios" ? "Relatórios Financeiros" : active}</h1><span>{active === "Visão geral" ? "Confira um resumo das suas finanças." : active === "Relatórios" ? "Acompanhe seus gastos e visualize seus dados em gráficos." : active === "Planos compartilhados" ? "Gerencie assinaturas em grupo e acompanhe os pagamentos." : "Organize seus gastos com clareza."}</span></div><div className="profile-chip"><span>{userName.slice(0, 2).toUpperCase()}</span><b>{userName}</b></div></header>
      {notice.text && <p className={`notice notice-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</p>}

      <AnimatePresence mode="wait" initial={false}>
      <motion.div className="page-content" key={active} initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? {} : { opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
      {active === "Planos compartilhados" ? <section className="shared-plans-view">
        <div className="shared-heading"><p className="eyebrow">DIVISÃO DE ASSINATURAS</p><div className="month-picker" onClick={() => { try { monthInputRef.current?.showPicker(); } catch { monthInputRef.current?.focus(); } }}><input ref={monthInputRef} aria-label="Mês dos pagamentos" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></div></div>
        <div className="plan-kpis"><article className="glass-panel plan-kpi plan-total-kpi"><span className="plan-kpi-icon"><FiUsers /></span><div><span>Total de assinaturas</span><strong>{plans.length}</strong></div><Suspense fallback={null}><Sparkline className="plan-kpi-sparkline" data={planGrowthData} /></Suspense></article><article className="glass-panel plan-kpi"><span className="plan-kpi-icon"><FiCheckCircle /></span><div><span>Já recebido ({monthLabel})</span><strong><MoneyCount value={planSummary.received} /></strong><i><b style={{ width: `${planSummary.total ? (planSummary.received / planSummary.total) * 100 : 0}%` }} /></i></div></article><article className="glass-panel plan-kpi"><span className="plan-kpi-icon warn"><FiAlertCircle /></span><div><span>Ainda falta receber</span><strong><MoneyCount value={planSummary.total - planSummary.received} /></strong><i className="bar-warn"><b style={{ width: `${planSummary.total ? ((planSummary.total - planSummary.received) / planSummary.total) * 100 : 0}%` }} /></i></div></article></div>
        <div className="plans-layout"><section className="plans-list-panel glass-panel"><header className="plans-list-heading"><div className="plans-heading-title"><FiMenu aria-hidden="true" /><h3>Minhas Assinaturas</h3></div><div className="plan-heading-actions"><button type="button" className={`delete-plan-button ${deleteMode ? "delete-mode-active" : ""}`} title="Selecionar assinatura para excluir" aria-label="Selecionar assinatura para excluir" onClick={() => setDeleteMode((current) => !current)} disabled={!plans.length}><FiTrash2 /></button><button type="button" className="new-plan-button" onClick={() => { setPlanModal(true); setPlanError(""); }}><FiPlus /> Nova Assinatura</button></div></header>
          {plans.length === 0 ? <p className="empty-state">Você ainda não cadastrou assinaturas compartilhadas.</p> : plans.map((plan) => {
            const paidCount = plan.participants.filter((person) => person.payments.some((payment) => payment.month === month && payment.paid)).length;
            return <motion.article layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25, delay: Math.min(plans.indexOf(plan) * 0.06, 0.24) }} className="plan-row glass-panel" key={plan._id}><ExpenseMark className="plan-logo" category="Assinaturas" name={plan.name} /><div className="plan-title"><strong>{plan.name}</strong><span><MoneyCount value={plan.pricePerPerson} /> por pessoa · {plan.participants.length} participantes</span><div className="participant-avatars">{plan.participants.slice(0, 5).map((person) => <span title={person.name} key={person._id}>{person.name.slice(0, 1).toUpperCase()}</span>)}{plan.participants.length > 5 && <span>+{plan.participants.length - 5}</span>}</div></div><div className="plan-due"><FiCalendar /><span>Vencimento<strong>{String(plan.dueDay).padStart(2, "0")}/{month.split("-")[1]}</strong></span></div><div className="plan-progress"><span>Status do mês</span><strong>{paidCount} / {plan.participants.length} pagos</strong><i><b style={{ width: `${(paidCount / plan.participants.length) * 100}%` }} /></i></div><div className="plan-row-actions">{deleteMode ? <button type="button" className="plan-delete-item delete-item-active" title={`Excluir ${plan.name}`} aria-label={`Excluir ${plan.name}`} onClick={() => deletePlan(plan)}><FiTrash2 /></button> : <details className="plan-people"><summary aria-label={`Ver participantes de ${plan.name}`}><FiChevronDown /></summary><div className="people-menu">{plan.participants.map((person) => { const paid = person.payments.some((payment) => payment.month === month && payment.paid); return <button type="button" key={person._id} onClick={() => setParticipantPaid(plan, person)}><span>{person.name}</span><span className={paid ? "person-paid" : "person-pending"}>{paid ? <><FiCheck /> Pago</> : <><FiClock /> Pendente</>}</span></button>; })}</div></details>}</div></motion.article>;
          })}</section>
            <aside className="plans-aside"><div className="month-card glass-panel"><FiCalendar /><strong>{monthLabel}</strong></div><section className="month-summary glass-panel"><h3>Resumo do mês</h3><span>Total das assinaturas</span><strong><MoneyCount value={planSummary.total} /></strong><div><FiCheckCircle /><span>Já recebido<b><MoneyCount value={planSummary.received} /></b></span></div><div><FiAlertCircle /><span>Ainda falta<b><MoneyCount value={planSummary.total - planSummary.received} /></b></span></div></section>{nextReminder && !reminderHidden && <div className="reminder-card"><FiBell /><button aria-label="Dispensar lembrete" onClick={() => setReminderHidden(true)}><FiX /></button><strong>Lembrete</strong><span>Dia {nextReminder.dueDay} é o vencimento do {nextReminder.name}.</span></div>}</aside>
        </div>
        <AnimatePresence>{planModal && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setPlanModal(false); }}><motion.form className="plan-modal glass-panel" initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.2 }} onSubmit={createPlan}><button type="button" className="modal-close" aria-label="Fechar" onClick={() => setPlanModal(false)}><FiX /></button><p className="eyebrow">NOVA DIVISÃO</p><h2>Cadastrar assinatura</h2>{planError && <p className="modal-error" role="alert">{planError}</p>}<label>Nome do plano<input autoFocus value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Ex.: Spotify" /></label><div className="modal-fields"><label>Valor por pessoa<input inputMode="decimal" value={planForm.pricePerPerson} onChange={(e) => setPlanForm({ ...planForm, pricePerPerson: e.target.value })} placeholder="R$ 0,00" /></label><label>Dia do vencimento<input type="number" min="1" max="31" value={planForm.dueDay} onChange={(e) => setPlanForm({ ...planForm, dueDay: e.target.value })} placeholder="Ex.: 15" /></label></div><label>Participantes <span className="muted">(separe por vírgula ou linha)</span><textarea rows="4" value={planForm.participants} onChange={(e) => setPlanForm({ ...planForm, participants: e.target.value })} placeholder={"Luiza, Paula, Maiara"} /></label><button className="new-plan-button modal-submit" type="submit"><FiSave /> Salvar assinatura</button></motion.form></motion.div>}</AnimatePresence>
      </section> : active === "Relatórios" ? <section className="expenses-page">
        <div className="expense-summary-grid">
          <article className="glass-panel expense-summary-card"><span className="expense-summary-icon"><FiCreditCard /></span><div><span>Total do mês</span><strong><MoneyCount value={expenseMonthTotals.total} /></strong><small>{expenseMonthTotals.total ? "Despesas registradas" : "Sem despesas neste mês"}</small></div><Suspense fallback={null}><Sparkline className="expense-sparkline" data={monthlyChartData.map(({ total }) => ({ value: total }))} /></Suspense></article>
          <article className="glass-panel expense-summary-card"><span className="expense-summary-icon paid"><FiCheckCircle /></span><div><span>Despesas pagas</span><strong><MoneyCount value={expenseMonthTotals.paid} /></strong><small>{expenseMonthTotals.total ? `${Math.round(expenseMonthTotals.paid / expenseMonthTotals.total * 100)}% do total` : "0% do total"}</small><i><b style={{ width: `${expenseMonthTotals.total ? expenseMonthTotals.paid / expenseMonthTotals.total * 100 : 0}%` }} /></i></div></article>
          <article className="glass-panel expense-summary-card"><span className="expense-summary-icon pending"><FiClock /></span><div><span>Pendentes</span><strong><MoneyCount value={expenseMonthTotals.pending} /></strong><small>{expenseMonthTotals.total ? `${Math.round(expenseMonthTotals.pending / expenseMonthTotals.total * 100)}% do total` : "0% do total"}</small><i className="expense-pending-bar"><b style={{ width: `${expenseMonthTotals.total ? expenseMonthTotals.pending / expenseMonthTotals.total * 100 : 0}%` }} /></i></div></article>
        </div>
        <div className="expenses-layout">
          <div className="expense-main-column">
            <Suspense fallback={<div className="expense-charts-grid chart-loading" role="status">Carregando gráficos...</div>}><ReportCharts categoryChartData={categoryChartData} expenseMonthTotals={expenseMonthTotals} monthlyChartData={monthlyChartData} monthLabel={monthLabel} money={money} /></Suspense>
          <section className="expense-table-panel glass-panel">
            <header className="expense-toolbar"><label className="expense-search"><FiSearch /><input value={expenseQuery} onChange={(event) => setExpenseQuery(event.target.value)} placeholder="Buscar descrição, categoria ou valor..." /></label><button type="button" className="new-plan-button" onClick={() => { clearForm(); setExpenseModal(true); }}><FiPlus /> Nova despesa</button></header>
            <div className="expense-table-scroll"><div className="expense-table-head"><span>Descrição</span><span>Categoria</span><span>Valor</span><span>Data</span><span>Status</span><span>Ações</span></div>
              {expenseRows.length ? expenseRows.map((expense, index) => <motion.article layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2, delay: Math.min(index * .025, .15) }} className="expense-table-row" key={expense._id}>
                <div className="expense-table-name"><ExpenseMark className="expense-table-icon" category={expense.category} name={expense.itemName} /><span><strong>{expense.itemName}</strong><small>{expense.description || "Despesa pessoal"}</small></span></div>
                <span className={`expense-category-tag ${expense.category === "Assinaturas" ? "subscription" : ""}`}>{expense.category}</span>
                <strong className="expense-table-value"><MoneyCount value={expense.value} /></strong>
                <time dateTime={new Date(expense.date).toISOString()}>{new Intl.DateTimeFormat("pt-BR").format(new Date(expense.date))}</time>
                <button type="button" className={`status-pill ${expense.isPaid ? "is-paid" : "is-pending"}`} onClick={() => togglePaid(expense)}>{expense.isPaid ? <><FiCheckCircle /> Paga</> : <><FiClock /> Pendente</>}</button>
                <div className="row-actions"><button title="Editar despesa" aria-label={`Editar ${expense.itemName}`} onClick={() => startEdit(expense)}><FiEdit2 /></button><button title="Excluir despesa" aria-label={`Excluir ${expense.itemName}`} onClick={() => deleteExpense(expense._id)}><FiTrash2 /></button></div>
              </motion.article>) : <p className="empty-state expense-table-empty">Nenhuma despesa corresponde aos filtros.</p>}
            </div>
            <footer className="expense-table-footer">Exibindo {expenseRows.length} de {monthExpenses.length} despesas</footer>
          </section>
          </div>
          <aside className="expense-filters glass-panel">
            <label className="expense-month-label"><FiCalendar /><input type="month" aria-label="Filtrar despesas por mês" value={expenseMonth} onChange={(event) => setExpenseMonth(event.target.value)} /></label>
            <div className="expense-filter-title"><h2><FiFilter /> Filtros</h2><button type="button" onClick={() => { setCategoryFilters([]); setExpenseStatus("Todas"); setMinExpense(""); setMaxExpense(""); setExpenseQuery(""); setExpenseSort("newest"); }}>Limpar</button></div>
            <fieldset className="expense-category-field" ref={categoryPickerRef}><legend>Categoria</legend><button type="button" className="expense-category-trigger" aria-expanded={categoryPickerOpen} onClick={() => setCategoryPickerOpen((open) => !open)}><span title={categoryFilters.join(", ")}>{categoryFilters.length ? categoryFilters.join(", ") : "Todas as categorias"}</span><FiChevronDown /></button>{categoryPickerOpen && <div className="expense-category-options">{categories.map((category) => <label key={category}><input type="checkbox" checked={categoryFilters.includes(category)} onChange={() => setCategoryFilters((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category])} /><span>{category}</span></label>)}</div>}</fieldset>
            <fieldset><legend>Status</legend><div className="expense-status-options">{["Todas", "Pagas", "Pendentes"].map((status) => <button type="button" key={status} className={expenseStatus === status ? "selected" : ""} onClick={() => setExpenseStatus(status)}>{status}</button>)}</div></fieldset>
            <fieldset><legend>Valor</legend><div className="expense-range">{[["Valor mínimo", "R$ Mín.", minExpense, setMinExpense], ["Valor máximo", "R$ Máx.", maxExpense, setMaxExpense]].map(([label, placeholder, value, update]) => <label className="expense-range-field" key={label}><span className="sr-only">{label}</span><input type="number" min="0" step="1" inputMode="decimal" placeholder={placeholder} value={value} onChange={(event) => update(event.target.value)} /><span className="expense-stepper"><button type="button" aria-label={`Diminuir ${label.toLowerCase()}`} title="Diminuir em R$ 1,00" onClick={() => update(String(Math.max(0, (Number(value) || 0) - 1)))}><FiChevronDown /></button><button type="button" aria-label={`Aumentar ${label.toLowerCase()}`} title="Aumentar em R$ 1,00" onClick={() => update(String((Number(value) || 0) + 1))}><FiChevronUp /></button></span></label>)}</div></fieldset>
            <div className="expense-sort-label" ref={expenseSortRef}><span>Ordenar por</span><button type="button" className="expense-sort-control" aria-expanded={expenseSortOpen} onClick={() => setExpenseSortOpen((open) => !open)}><span>{({ newest: "Mais recentes", oldest: "Mais antigas", highest: "Maior valor", lowest: "Menor valor" })[expenseSort]}</span><FiChevronDown /></button>{expenseSortOpen && <div className="expense-sort-options">{[["newest", "Mais recentes"], ["oldest", "Mais antigas"], ["highest", "Maior valor"], ["lowest", "Menor valor"]].map(([value, label]) => <button type="button" key={value} className={expenseSort === value ? "selected" : ""} onClick={() => { setExpenseSort(value); setExpenseSortOpen(false); }}>{label}</button>)}</div>}</div>
            <button className="expense-overview-button" type="button" onClick={() => setActive("Visão geral")}><FiCheckCircle /> Visão geral <FiChevronDown /></button>
          </aside>
        </div>
        <AnimatePresence>{expenseModal && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) { setExpenseModal(false); clearForm(); } }}><motion.form className="plan-modal glass-panel expense-modal" onSubmit={saveExpense} initial={reduceMotion ? false : { opacity: 0, y: 16, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}><button type="button" className="modal-close" aria-label="Fechar" onClick={() => { setExpenseModal(false); clearForm(); }}><FiX /></button><p className="eyebrow">{editing ? "ATUALIZAÇÃO" : "NOVA MOVIMENTAÇÃO"}</p><h2>{editing ? "Editar despesa" : "Cadastrar despesa"}</h2>{notice.type === "error" && notice.text && <p className="modal-error" role="alert">{notice.text}</p>}
          <label className={fieldErrors.itemName ? "field-error" : ""}>Nome da despesa<input aria-invalid={Boolean(fieldErrors.itemName)} autoFocus value={form.itemName} onChange={(event) => { setForm({ ...form, itemName: event.target.value }); setFieldErrors({ ...fieldErrors, itemName: "" }); }} placeholder="Ex.: Supermercado" />{fieldErrors.itemName && <small>{fieldErrors.itemName}</small>}</label>
          <div className="modal-fields"><label className={fieldErrors.value ? "field-error" : ""}>Valor<input aria-invalid={Boolean(fieldErrors.value)} inputMode="decimal" value={form.value} onChange={(event) => { setForm({ ...form, value: event.target.value.replace(/[^\d,.]/g, "") }); setFieldErrors({ ...fieldErrors, value: "" }); }} onBlur={() => { const parsed = Number(String(form.value).replace(",", ".")); if (Number.isFinite(parsed) && parsed > 0) setForm({ ...form, value: parsed.toFixed(2).replace(".", ",") }); }} placeholder="R$ 0,00" />{fieldErrors.value && <small>{fieldErrors.value}</small>}</label><label className={fieldErrors.category ? "field-error" : ""}>Categoria<div className="expense-form-category-picker" ref={expenseFormCategoryRef}><button type="button" className="expense-form-category-trigger" aria-invalid={Boolean(fieldErrors.category)} aria-expanded={expenseFormCategoryOpen} onClick={() => setExpenseFormCategoryOpen((open) => !open)}><span>{form.category || "Selecione"}</span><FiChevronDown /></button>{expenseFormCategoryOpen && <div className="expense-form-category-options">{categories.map((category) => <button type="button" key={category} className={form.category === category ? "selected" : ""} onClick={() => { setForm({ ...form, category }); setFieldErrors({ ...fieldErrors, category: "" }); setExpenseFormCategoryOpen(false); }}>{category}</button>)}</div>}</div>{fieldErrors.category && <small>{fieldErrors.category}</small>}</label></div>
          <label>Descrição (opcional)<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Detalhes sobre o gasto" /></label><button className="new-plan-button modal-submit" type="submit"><FiSave /> {editing ? "Salvar alterações" : "Salvar despesa"}</button>{editing && <button className="cancel-button" type="button" onClick={() => { clearForm(); setExpenseModal(false); }}>Cancelar edição</button>}
        </motion.form></motion.div>}</AnimatePresence>
      </section> : active === "Minha conta" ? <section className="account-panel glass-panel"><div className="account-avatar">{userName.slice(0, 2).toUpperCase()}</div><p className="eyebrow">PERFIL</p><h2>{profile ? `${profile.firstName} ${profile.lastName}` : userName}</h2><p className="muted">Conta conectada à sua carteira digital</p><div className="account-info"><span>E-mail</span><strong>{profile?.email || "Não disponível"}</strong></div></section> : <>
        {active === "Visão geral" && <section className="hero-grid">
          <article className="summary-card glass-panel"><div className="card-icon">R$</div><div><span className="muted">Resumo das despesas</span><strong className="total-number"><MoneyCount value={totals.total} /></strong></div><Suspense fallback={null}><Sparkline className="sparkline" data={monthlyChartData.map(({ total }) => ({ value: total }))} /></Suspense></article>
          <article className="metric-card glass-panel"><div className="metric-icon"><FiCheckCircle /></div><div><span>Pagas</span><strong><MoneyCount value={totals.paid} /></strong></div></article>
          <article className="metric-card glass-panel"><div className="metric-icon pending-icon"><FiClock /></div><div><span>Pendentes</span><strong><MoneyCount value={totals.pending} /></strong></div></article>
          <article className="progress-card glass-panel"><div className="progress-ring" style={{ "--progress": `${paidPercent}%` }}><span>{paidPercent}%</span></div><div><strong>Despesas pagas</strong><span className="muted">do total registrado</span></div></article>
        </section>}
        <section className="content-grid">
          <div className="list-panel glass-panel">
            <div className="section-heading"><div><p className="eyebrow">MOVIMENTAÇÕES</p><h2>{active === "Visão geral" ? "Despesas recentes" : "Todas as despesas"}</h2></div><div className="filter-pills">{["Todas", "Pagas", "Pendentes"].map((option) => <button key={option} className={filter === option ? "filter-pill selected" : "filter-pill"} onClick={() => setFilter(option)}>{option}</button>)}</div></div>
            <div className="expense-list"><ExpenseRows items={(active === "Visão geral" ? visibleExpenses.slice(0, 5) : visibleExpenses)} onToggle={togglePaid} onEdit={startEdit} onDelete={deleteExpense} /></div>
            {active === "Visão geral" && <button className="text-action" onClick={() => setActive("Relatórios")}>Ver todas as despesas <span>›</span></button>}
          </div>
          <form className="quick-form glass-panel" onSubmit={saveExpense}>
            <div className="quick-form-head"><span className="eyebrow">AÇÃO RÁPIDA</span><h2>{editing ? "Editar despesa" : "Nova despesa"}</h2></div>
            <label className={fieldErrors.itemName ? "field-error" : ""}>Nome da despesa<input aria-invalid={Boolean(fieldErrors.itemName)} value={form.itemName} onChange={(e) => { setForm({ ...form, itemName: e.target.value }); setFieldErrors({ ...fieldErrors, itemName: "" }); }} placeholder="Ex: Supermercado" />{fieldErrors.itemName && <small>{fieldErrors.itemName}</small>}</label>
            <label className={fieldErrors.value ? "field-error" : ""}>Valor<input aria-invalid={Boolean(fieldErrors.value)} type="text" inputMode="decimal" value={form.value} onChange={(e) => { setForm({ ...form, value: e.target.value.replace(/[^\d,.]/g, "") }); setFieldErrors({ ...fieldErrors, value: "" }); }} onBlur={() => { const parsed = Number(String(form.value).replace(",", ".")); if (Number.isFinite(parsed) && parsed > 0) setForm({ ...form, value: parsed.toFixed(2).replace(".", ",") }); }} placeholder="R$ 0,00" />{fieldErrors.value && <small>{fieldErrors.value}</small>}</label>
            <label className={fieldErrors.category ? "field-error" : ""}>Categoria<select aria-invalid={Boolean(fieldErrors.category)} value={form.category} onChange={(e) => { setForm({ ...form, category: e.target.value }); setFieldErrors({ ...fieldErrors, category: "" }); }}><option value="">Selecione uma categoria</option>{categories.map((category) => <option key={category}>{category}</option>)}</select>{fieldErrors.category && <small>{fieldErrors.category}</small>}</label>
            <label><span className="description-label">Descrição (opcional)</span><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Detalhes sobre o gasto" /></label>
            <button className="primary-button" type="submit"><FiSave /> {editing ? "Salvar alterações" : "Salvar despesa"}</button>
            {editing && <button className="cancel-button" type="button" onClick={clearForm}>Cancelar edição</button>}
          </form>
        </section>
      </>}
      </motion.div>
      </AnimatePresence>
    </main>
  </div>;
}

export default Dashboard;
