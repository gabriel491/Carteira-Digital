import { useId } from "react";
import { FiPieChart, FiTrendingUp } from "react-icons/fi";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

export function Sparkline({ data, className = "" }) {
  const gradientId = useId().replace(/:/g, "");
  return <div className={`sparkline-chart ${className}`} aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data}><defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8BE34B" stopOpacity={0.3} /><stop offset="100%" stopColor="#8BE34B" stopOpacity={0} /></linearGradient></defs><Area type="natural" dataKey="value" stroke="#8BE34B" strokeWidth={2} fill={`url(#${gradientId})`} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div>;
}

function ReportCharts({ categoryChartData, expenseMonthTotals, incomeChartData, monthLabel, money }) {
  return <div className="reports-visuals">
    <section className="report-chart-panel glass-panel income-expense-chart">
      <header className="report-chart-heading"><h2>Receitas x Despesas</h2><span>Últimos 6 meses</span></header>
      <div className="monthly-chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={incomeChartData} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="rgba(218,247,214,.1)"/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:"rgba(242,244,233,.72)",fontSize:11 }}/><YAxis axisLine={false} tickLine={false} width={42} tick={{ fill:"rgba(242,244,233,.6)",fontSize:10 }} tickFormatter={(v)=>v>=1000?`${(v/1000).toLocaleString("pt-BR")}k`:v}/><Tooltip formatter={(v)=>money.format(Number(v))}/><Legend/><Bar dataKey="income" name="Receitas" fill="#8be34b" radius={[5,5,0,0]}/><Bar dataKey="expense" name="Despesas" fill="#f1bd17" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
    </section>
    <section className="report-chart-panel glass-panel">
      <header className="report-chart-heading"><h2><FiPieChart /> Despesas por categoria</h2><span>{monthLabel}</span></header>
      {categoryChartData.length ? <div className="category-chart-layout">
        <div className="category-donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryChartData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={3} stroke="none">{categoryChartData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip formatter={(value) => money.format(Number(value))} contentStyle={{ background: "rgba(9,35,21,.96)", border: "1px solid rgba(218,247,214,.2)", borderRadius: 10, color: "#f2f4e9" }} /></PieChart></ResponsiveContainer><div className="category-donut-center"><strong>{money.format(expenseMonthTotals.total)}</strong><span>Total</span></div></div>
        <div className="category-chart-legend">{categoryChartData.map((item) => <div className="category-chart-item" key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><b>{expenseMonthTotals.total ? (item.value / expenseMonthTotals.total * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : 0}%</b><strong>{money.format(item.value)}</strong></div>)}</div>
      </div> : <p className="chart-empty">Sem despesas neste período.</p>}
    </section>
  </div>;
}

export function FinanceSummary({ summaryRows, balanceChange, money }) {
  return <section className="report-chart-panel glass-panel finance-summary"><header className="report-chart-heading"><h2><FiTrendingUp/> Resumo Financeiro</h2></header><div className="finance-summary-content"><Sparkline data={summaryRows.map((r)=>({value:r.actualBalance}))} className="finance-summary-spark"/><div className="finance-summary-values"><span><i className="income-dot"/>Receitas recebidas</span><strong>{money.format(summaryRows.at(-1)?.income||0)}</strong><span><i className="expense-dot"/>Despesas pagas</span><strong>{money.format(summaryRows.at(-1)?.paidExpense||0)}</strong></div><div className="finance-summary-change"><span>Seu saldo {balanceChange >= 0 ? "aumentou" : "diminuiu"} <FiTrendingUp/></span><strong>{balanceChange >= 0 ? "+" : "−"}{Math.abs(balanceChange).toLocaleString("pt-BR",{maximumFractionDigits:1})}%</strong><small>em relação ao mês anterior</small></div></div></section>;
}

export default ReportCharts;
