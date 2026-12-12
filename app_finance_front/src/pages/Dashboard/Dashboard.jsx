import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import gsap from "gsap";
import { FiAlertCircle, FiBell, FiCalendar, FiCheck, FiCheckCircle, FiChevronDown, FiClock, FiCreditCard, FiEdit2, FiHome, FiLogOut, FiMenu, FiPlus, FiSave, FiTag, FiTrash2, FiUser, FiUsers, FiX } from "react-icons/fi";
import api from "../../services/api";
import "./Dashboard.css";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const sections = ["Visão geral", "Despesas", "Planos compartilhados", "Minha conta"];
const categories = ["Moradia", "Alimentação", "Transporte", "Serviços", "Saúde", "Lazer", "Outros"];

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
    <span className="expense-symbol" aria-hidden="true"><FiTag /></span>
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
  const [reminderHidden, setReminderHidden] = useState(false);
  const [deleteMode, setDeleteMode] = useState(false);
  const [planForm, setPlanForm] = useState({ name: "", pricePerPerson: "", dueDay: "", participants: "" });
  const [planError, setPlanError] = useState("");
  const monthInputRef = useRef(null);
  const shellRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState("Visão geral");
  const [filter, setFilter] = useState("Todas");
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
    setActive("Despesas");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const logout = () => {
    ["@FinanceApp:token", "@FinanceApp:userId", "@FinanceApp:userName"].forEach((key) => localStorage.removeItem(key));
    navigate("/", { replace: true });
  };

  return <div className="finance-shell" ref={shellRef}>
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <a className="brand-mark" href="#inicio" onClick={(e) => { e.preventDefault(); setActive("Visão geral"); }}>cd<span>_</span></a>
      <nav className="side-nav" aria-label="Navegação principal">{sections.map((section, index) => <button key={section} className={active === section ? "nav-item active" : "nav-item"} onClick={() => { setActive(section); setMenuOpen(false); }}><span className="nav-icon">{[<FiHome />, <FiCreditCard />, <FiUsers />, <FiUser />][index]}</span>{section}</button>)}</nav>
      <button className="logout-button" onClick={logout}><FiLogOut />Sair</button>
    </aside>
    {menuOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
    <main className="main-panel">
      <header className="topbar"><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}>{menuOpen ? <FiX /> : <FiMenu />}</button><div className="welcome"><p>Carteira Digital</p><h1>{active === "Visão geral" ? `Bom dia, ${userName}!` : active}</h1><span>{active === "Visão geral" ? "Confira um resumo das suas finanças." : active === "Planos compartilhados" ? "Gerencie assinaturas em grupo e acompanhe os pagamentos." : "Organize seus gastos com clareza."}</span></div><div className="profile-chip"><span>{userName.slice(0, 2).toUpperCase()}</span><b>{userName}</b></div></header>
      {notice.text && <p className={`notice notice-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</p>}

      <AnimatePresence mode="wait" initial={false}>
      <motion.div className="page-content" key={active} initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? {} : { opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
      {active === "Planos compartilhados" ? <section className="shared-plans-view">
        <div className="shared-heading"><p className="eyebrow">DIVISÃO DE ASSINATURAS</p><div className="month-picker" onClick={() => { try { monthInputRef.current?.showPicker(); } catch { monthInputRef.current?.focus(); } }}><input ref={monthInputRef} aria-label="Mês dos pagamentos" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></div></div>
        <div className="plan-kpis"><article className="glass-panel plan-kpi"><span className="plan-kpi-icon"><FiUsers /></span><div><span>Total de assinaturas</span><strong>{plans.length}</strong></div></article><article className="glass-panel plan-kpi"><span className="plan-kpi-icon"><FiCheckCircle /></span><div><span>Já recebido ({monthLabel})</span><strong><MoneyCount value={planSummary.received} /></strong><i><b style={{ width: `${planSummary.total ? (planSummary.received / planSummary.total) * 100 : 0}%` }} /></i></div></article><article className="glass-panel plan-kpi"><span className="plan-kpi-icon warn"><FiAlertCircle /></span><div><span>Ainda falta receber</span><strong><MoneyCount value={planSummary.total - planSummary.received} /></strong><i className="bar-warn"><b style={{ width: `${planSummary.total ? ((planSummary.total - planSummary.received) / planSummary.total) * 100 : 0}%` }} /></i></div></article></div>
        <div className="plans-layout"><section className="plans-list-panel glass-panel"><header className="plans-list-heading"><div className="plans-heading-title"><FiMenu aria-hidden="true" /><h3>Minhas Assinaturas</h3></div><div className="plan-heading-actions"><button type="button" className={`delete-plan-button ${deleteMode ? "delete-mode-active" : ""}`} title="Selecionar assinatura para excluir" aria-label="Selecionar assinatura para excluir" onClick={() => setDeleteMode((current) => !current)} disabled={!plans.length}><FiTrash2 /></button><button type="button" className="new-plan-button" onClick={() => { setPlanModal(true); setPlanError(""); }}><FiPlus /> Nova Assinatura</button></div></header>
          {plans.length === 0 ? <p className="empty-state">Você ainda não cadastrou assinaturas compartilhadas.</p> : plans.map((plan) => {
            const paidCount = plan.participants.filter((person) => person.payments.some((payment) => payment.month === month && payment.paid)).length;
            return <motion.article layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25, delay: Math.min(plans.indexOf(plan) * 0.06, 0.24) }} className="plan-row glass-panel" key={plan._id}><div className="plan-logo"><FiCreditCard /></div><div className="plan-title"><strong>{plan.name}</strong><span><MoneyCount value={plan.pricePerPerson} /> por pessoa · {plan.participants.length} participantes</span><div className="participant-avatars">{plan.participants.slice(0, 5).map((person) => <span title={person.name} key={person._id}>{person.name.slice(0, 1).toUpperCase()}</span>)}{plan.participants.length > 5 && <span>+{plan.participants.length - 5}</span>}</div></div><div className="plan-due"><FiCalendar /><span>Vencimento<strong>{String(plan.dueDay).padStart(2, "0")}/{month.split("-")[1]}</strong></span></div><div className="plan-progress"><span>Status do mês</span><strong>{paidCount} / {plan.participants.length} pagos</strong><i><b style={{ width: `${(paidCount / plan.participants.length) * 100}%` }} /></i></div><div className="plan-row-actions">{deleteMode ? <button type="button" className="plan-delete-item delete-item-active" title={`Excluir ${plan.name}`} aria-label={`Excluir ${plan.name}`} onClick={() => deletePlan(plan)}><FiTrash2 /></button> : <details className="plan-people"><summary aria-label={`Ver participantes de ${plan.name}`}><FiChevronDown /></summary><div className="people-menu">{plan.participants.map((person) => { const paid = person.payments.some((payment) => payment.month === month && payment.paid); return <button type="button" key={person._id} onClick={() => setParticipantPaid(plan, person)}><span>{person.name}</span><span className={paid ? "person-paid" : "person-pending"}>{paid ? <><FiCheck /> Pago</> : <><FiClock /> Pendente</>}</span></button>; })}</div></details>}</div></motion.article>;
          })}</section>
            <aside className="plans-aside"><div className="month-card glass-panel"><FiCalendar /><strong>{monthLabel}</strong></div><section className="month-summary glass-panel"><h3>Resumo do mês</h3><span>Total das assinaturas</span><strong><MoneyCount value={planSummary.total} /></strong><div><FiCheckCircle /><span>Já recebido<b><MoneyCount value={planSummary.received} /></b></span></div><div><FiAlertCircle /><span>Ainda falta<b><MoneyCount value={planSummary.total - planSummary.received} /></b></span></div></section>{nextReminder && !reminderHidden && <div className="reminder-card"><FiBell /><button aria-label="Dispensar lembrete" onClick={() => setReminderHidden(true)}><FiX /></button><strong>Lembrete</strong><span>Dia {nextReminder.dueDay} é o vencimento do {nextReminder.name}.</span></div>}</aside>
        </div>
        <AnimatePresence>{planModal && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setPlanModal(false); }}><motion.form className="plan-modal glass-panel" initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.2 }} onSubmit={createPlan}><button type="button" className="modal-close" aria-label="Fechar" onClick={() => setPlanModal(false)}><FiX /></button><p className="eyebrow">NOVA DIVISÃO</p><h2>Cadastrar assinatura</h2>{planError && <p className="modal-error" role="alert">{planError}</p>}<label>Nome do plano<input autoFocus value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Ex.: Spotify" /></label><div className="modal-fields"><label>Valor por pessoa<input inputMode="decimal" value={planForm.pricePerPerson} onChange={(e) => setPlanForm({ ...planForm, pricePerPerson: e.target.value })} placeholder="R$ 0,00" /></label><label>Dia do vencimento<input type="number" min="1" max="31" value={planForm.dueDay} onChange={(e) => setPlanForm({ ...planForm, dueDay: e.target.value })} placeholder="Ex.: 15" /></label></div><label>Participantes <span className="muted">(separe por vírgula ou linha)</span><textarea rows="4" value={planForm.participants} onChange={(e) => setPlanForm({ ...planForm, participants: e.target.value })} placeholder={"Luiza, Paula, Maiara"} /></label><button className="new-plan-button modal-submit" type="submit"><FiSave /> Salvar assinatura</button></motion.form></motion.div>}</AnimatePresence>
      </section> : active === "Minha conta" ? <section className="account-panel glass-panel"><div className="account-avatar">{userName.slice(0, 2).toUpperCase()}</div><p className="eyebrow">PERFIL</p><h2>{profile ? `${profile.firstName} ${profile.lastName}` : userName}</h2><p className="muted">Conta conectada à sua carteira digital</p><div className="account-info"><span>E-mail</span><strong>{profile?.email || "Não disponível"}</strong></div></section> : <>
        {active === "Visão geral" && <section className="hero-grid">
          <article className="summary-card glass-panel"><div className="card-icon">R$</div><div><span className="muted">Resumo das despesas</span><strong className="total-number"><MoneyCount value={totals.total} /></strong></div><div className="sparkline" aria-hidden="true">⌁</div></article>
          <article className="metric-card glass-panel"><div className="metric-icon"><FiCheckCircle /></div><div><span>Pagas</span><strong><MoneyCount value={totals.paid} /></strong></div></article>
          <article className="metric-card glass-panel"><div className="metric-icon pending-icon"><FiClock /></div><div><span>Pendentes</span><strong><MoneyCount value={totals.pending} /></strong></div></article>
          <article className="progress-card glass-panel"><div className="progress-ring" style={{ "--progress": `${paidPercent}%` }}><span>{paidPercent}%</span></div><div><strong>Despesas pagas</strong><span className="muted">do total registrado</span></div></article>
        </section>}
        <section className="content-grid">
          <div className="list-panel glass-panel">
            <div className="section-heading"><div><p className="eyebrow">MOVIMENTAÇÕES</p><h2>{active === "Visão geral" ? "Despesas recentes" : "Todas as despesas"}</h2></div><div className="filter-pills">{["Todas", "Pagas", "Pendentes"].map((option) => <button key={option} className={filter === option ? "filter-pill selected" : "filter-pill"} onClick={() => setFilter(option)}>{option}</button>)}</div></div>
            <div className="expense-list"><ExpenseRows items={(active === "Visão geral" ? visibleExpenses.slice(0, 5) : visibleExpenses)} onToggle={togglePaid} onEdit={startEdit} onDelete={deleteExpense} /></div>
            {active === "Visão geral" && <button className="text-action" onClick={() => setActive("Despesas")}>Ver todas as despesas <span>›</span></button>}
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
