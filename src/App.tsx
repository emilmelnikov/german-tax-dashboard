import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calculator,
  Church,
  HeartPulse,
  Landmark,
  Percent,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { calculate, defaultInputs, TaxInputs } from "./tax";

const currency = new Intl.NumberFormat("en-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const currencyPrecise = new Intl.NumberFormat("en-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});

const percent = new Intl.NumberFormat("en-DE", {
  style: "percent",
  maximumFractionDigits: 1,
});

const COLORS = ["#2f7d6d", "#c05621", "#5967d8", "#d5a021", "#8b5cf6", "#d63f5c", "#374151"];

const tooltipCurrency = (value: unknown) => currencyPrecise.format(Number(value ?? 0));

const cardClass = "rounded-lg border border-[#cdd8d3] bg-white shadow-[0_18px_60px_rgb(42_54_49_/_8%)]";
const sectionTitleClass = "mt-2 flex items-center gap-2 text-[0.86rem] font-bold uppercase text-[#4c635d] first:mt-0";
const fieldClass = "grid gap-[7px]";
const fieldLabelClass = "text-[0.88rem] font-bold text-[#475a55]";
const inputClass =
  "min-h-11 w-full rounded-[7px] border border-[#cbd7d2] bg-[#fbfdfc] px-3 text-[#17211f] outline-none focus:border-[#2f7d6d] focus:ring-[3px] focus:ring-[#b8dfd5]";
const segmentedClass = "grid grid-cols-2 gap-1 rounded-lg border border-[#d8e1dd] bg-[#f3f6f5] p-1";
const linkClass = "font-bold text-[#286c5e] underline decoration-1 underline-offset-3";

const segmentedButtonClass = (active: boolean) =>
  `min-h-[38px] rounded-md border-0 font-bold ${
    active ? "bg-white text-[#10231d] shadow-[0_1px_4px_rgb(20_36_30_/_12%)]" : "bg-transparent text-[#4d5c58]"
  }`;

function App() {
  const [inputs, setInputs] = useState<TaxInputs>(defaultInputs);
  const result = useMemo(() => calculate(inputs), [inputs]);

  const update = <K extends keyof TaxInputs>(key: K, value: TaxInputs[K]) => {
    setInputs((current) => ({ ...current, [key]: value }));
  };

  const pieData = [
    { name: "Net pay", value: result.netAnnual },
    { name: "Income tax", value: result.taxes.incomeTax },
    { name: "Solidarity", value: result.taxes.solidarity },
    { name: "Church tax", value: result.taxes.churchTax },
    { name: "Pension", value: result.contributions.pension },
    {
      name: "Health & care",
      value: result.contributions.health + result.contributions.nursingCare + result.contributions.privateHealth,
    },
    { name: "Unemployment", value: result.contributions.unemployment },
  ].filter((item) => item.value > 0.01);

  const barData = [
    { name: "Gross", value: result.grossAnnual },
    { name: "Deductions", value: result.deductionsAnnual },
    { name: "Net", value: result.netAnnual },
  ];

  return (
    <main className="min-h-screen p-3.5 sm:p-[18px] lg:p-7">
      <section className="mx-auto mb-[22px] grid max-w-[1480px] gap-6 sm:flex sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[0.86rem] font-bold uppercase text-[#4c635d]">
            <Calculator size={18} />
            2026 German salary estimator
          </div>
          <h1 className="my-2 text-[clamp(2.3rem,5vw,4.7rem)] leading-[0.95] tracking-normal">Income tax breakdown</h1>
          <p className="m-0 max-w-[820px] text-[1.05rem] leading-relaxed text-[#5b6b67]">
            Enter gross or net pay and the dashboard recalculates wage tax, solidarity surcharge, church tax, social
            contributions, take-home pay, and the reverse gross estimate.
          </p>
        </div>
        <button
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#c9d4cf] bg-white text-[#25332f] hover:bg-[#f7faf9]"
          type="button"
          onClick={() => setInputs(defaultInputs)}
          aria-label="Reset inputs"
        >
          <RotateCcw size={20} />
        </button>
      </section>

      <section className="mx-auto grid max-w-[1480px] items-start gap-[22px] lg:grid-cols-[minmax(300px,380px)_1fr]">
        <aside className={`${cardClass} grid gap-3.5 p-3.5 sm:p-[18px] lg:sticky lg:top-[18px]`} aria-label="Calculator inputs">
          <div className={sectionTitleClass}>
            <Wallet size={18} />
            Pay
          </div>

          <div className={segmentedClass}>
            <button className={segmentedButtonClass(inputs.entryMode === "gross")} onClick={() => update("entryMode", "gross")}>
              Gross
            </button>
            <button className={segmentedButtonClass(inputs.entryMode === "net")} onClick={() => update("entryMode", "net")}>
              Net
            </button>
          </div>

          <label className={fieldClass}>
            <span className={fieldLabelClass}>{inputs.entryMode === "gross" ? "Gross amount" : "Target net amount"}</span>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="50"
              value={inputs.amount}
              onChange={(event) => update("amount", Number(event.target.value))}
            />
          </label>

          <div className={segmentedClass}>
            <button className={segmentedButtonClass(inputs.period === "monthly")} onClick={() => update("period", "monthly")}>
              Monthly
            </button>
            <button className={segmentedButtonClass(inputs.period === "yearly")} onClick={() => update("period", "yearly")}>
              Yearly
            </button>
          </div>

          <div className={sectionTitleClass}>
            <Landmark size={18} />
            Tax
          </div>

          <label className={fieldClass}>
            <span className={fieldLabelClass}>Tax class</span>
            <select
              className={inputClass}
              value={inputs.taxClass}
              onChange={(event) => update("taxClass", event.target.value as TaxInputs["taxClass"])}
            >
              <option value="I">I - single / separated</option>
              <option value="II">II - single parent</option>
              <option value="III">III - married, higher earner</option>
              <option value="IV">IV - married, similar earners</option>
              <option value="V">V - married, lower earner</option>
              <option value="VI">VI - second job</option>
            </select>
          </label>

          <label className={fieldClass}>
            <span className={fieldLabelClass}>Children</span>
            <input
              className={inputClass}
              type="number"
              min="0"
              max="8"
              value={inputs.children}
              onChange={(event) => update("children", Number(event.target.value))}
            />
          </label>

          <label className={fieldClass}>
            <span className={fieldLabelClass}>Annual tax allowance</span>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="100"
              value={inputs.annualTaxAllowance}
              onChange={(event) => update("annualTaxAllowance", Number(event.target.value))}
            />
          </label>

          <label className={fieldClass}>
            <span className={fieldLabelClass}>Church tax</span>
            <select
              className={inputClass}
              value={inputs.churchState}
              onChange={(event) => update("churchState", event.target.value as TaxInputs["churchState"])}
            >
              <option value="none">None</option>
              <option value="bw-by">Baden-Wurttemberg / Bavaria, 8%</option>
              <option value="other">Other federal states, 9%</option>
            </select>
          </label>

          <div className={sectionTitleClass}>
            <ShieldCheck size={18} />
            Insurance
          </div>

          <label className={fieldClass}>
            <span className={fieldLabelClass}>Health insurance</span>
            <select
              className={inputClass}
              value={inputs.healthInsurance}
              onChange={(event) => update("healthInsurance", event.target.value as TaxInputs["healthInsurance"])}
            >
              <option value="statutory">Statutory</option>
              <option value="private">Private</option>
            </select>
          </label>

          {inputs.healthInsurance === "statutory" ? (
            <label className={fieldClass}>
              <span className={fieldLabelClass}>Additional health rate, total %</span>
              <input
                className={inputClass}
                type="number"
                min="0"
                max="8"
                step="0.1"
                value={inputs.additionalHealthRate}
                onChange={(event) => update("additionalHealthRate", Number(event.target.value))}
              />
            </label>
          ) : (
            <label className={fieldClass}>
              <span className={fieldLabelClass}>Private health premium / month</span>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="25"
                value={inputs.privateHealthMonthly}
                onChange={(event) => update("privateHealthMonthly", Number(event.target.value))}
              />
            </label>
          )}

          <div className="grid gap-[9px] sm:grid-cols-2">
            <Switch checked={inputs.pensionInsurance} onChange={(checked) => update("pensionInsurance", checked)} label="Pension" />
            <Switch checked={inputs.unemploymentInsurance} onChange={(checked) => update("unemploymentInsurance", checked)} label="Unemployment" />
            <Switch checked={inputs.nursingCareInsurance} onChange={(checked) => update("nursingCareInsurance", checked)} label="Nursing care" />
            <Switch checked={inputs.ageOver23} onChange={(checked) => update("ageOver23", checked)} label="23 or older" />
            <Switch checked={inputs.inSaxony} onChange={(checked) => update("inSaxony", checked)} label="Saxony" />
          </div>
        </aside>

        <section className="grid gap-[18px]">
          <div className="grid gap-3.5 md:grid-cols-3">
            <Metric label="Gross salary" value={currency.format(result.grossAnnual)} sub={`${currencyPrecise.format(result.grossMonthly)} monthly`} />
            <Metric label="Net salary" value={currency.format(result.netAnnual)} sub={`${currencyPrecise.format(result.netMonthly)} monthly`} tone="green" />
            <Metric label="Total deductions" value={currency.format(result.deductionsAnnual)} sub={`${percent.format(result.effectiveRate)} of gross`} tone="amber" />
          </div>

          <div className="grid gap-[18px] xl:grid-cols-2">
            <article className={`${cardClass} p-3.5 sm:p-5`}>
              <div className="mb-3 grid gap-1 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                <h2 className="m-0 text-xl font-bold">Annual breakdown</h2>
                <span className="text-[0.88rem] font-bold text-[#63756f]">
                  {inputs.entryMode === "net" ? "Reverse calculated gross" : "From entered gross"}
                </span>
              </div>
              <div className="h-[310px]">
                <ResponsiveContainer width="100%" height={310}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={74} outerRadius={112} paddingAngle={2}>
                      {pieData.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={tooltipCurrency} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid gap-2">
                {pieData.map((item, index) => (
                  <div key={item.name} className="grid grid-cols-[12px_minmax(0,1fr)_auto] items-center gap-[9px] text-[0.93rem] text-[#42544f]">
                    <span className="h-3 w-3 rounded-[3px]" style={{ background: COLORS[index % COLORS.length] }} />
                    <span>{item.name}</span>
                    <strong className="font-bold text-[#17211f] tabular-nums">{currencyPrecise.format(item.value)}</strong>
                  </div>
                ))}
              </div>
            </article>

            <article className={`${cardClass} p-3.5 sm:p-5`}>
              <div className="mb-3 grid gap-1 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                <h2 className="m-0 text-xl font-bold">Gross to net</h2>
                <span className="text-[0.88rem] font-bold text-[#63756f]">Annual amounts</span>
              </div>
              <ResponsiveContainer width="100%" height={270}>
                <BarChart data={barData} margin={{ top: 18, right: 16, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d7dde2" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`} tickLine={false} axisLine={false} width={44} />
                  <Tooltip formatter={tooltipCurrency} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#2f7d6d" />
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-4 grid gap-2.5">
                <Fact icon={<Percent size={18} />} label="Marginal tax rate" value={percent.format(result.marginalRate)} />
                <Fact icon={<HeartPulse size={18} />} label="Taxable income" value={currencyPrecise.format(result.taxableIncome)} />
                <Fact icon={<Church size={18} />} label="Employer cost" value={currencyPrecise.format(result.employerCostAnnual)} />
              </div>
            </article>
          </div>

          <section className={`${cardClass} grid gap-3 p-3.5 sm:p-5`}>
            <h2 className="m-0 text-xl font-bold">Detailed deductions</h2>
            <div className="grid overflow-hidden rounded-lg border border-[#dbe4e0]">
              <Row label="Income tax" annual={result.taxes.incomeTax} />
              <Row label="Solidarity surcharge" annual={result.taxes.solidarity} />
              <Row label="Church tax" annual={result.taxes.churchTax} />
              <Row label="Pension insurance" annual={result.contributions.pension} />
              <Row label="Health insurance" annual={result.contributions.health + result.contributions.privateHealth} />
              <Row label="Nursing care insurance" annual={result.contributions.nursingCare} />
              <Row label="Unemployment insurance" annual={result.contributions.unemployment} />
            </div>
          </section>

          <p className="m-0 text-sm leading-normal text-[#647671]">
            Estimator uses 2026 tariff and social-security parameters with simplified payroll deductions. It is useful
            for planning, not a substitute for official payroll software or tax advice.
          </p>
          <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-sm text-[#42544f]" aria-label="Formula sources">
            <a className={linkClass} href="https://esth.bundesfinanzministerium.de/lsth/2026/A-Einkommensteuergesetz/IV-Tarif-31-34b/Paragraf-32a/inhalt.html">
              BMF income tax tariff
            </a>
            <a className={linkClass} href="https://lsth.bundesfinanzministerium.de/lsth/2026/B-Anhaenge/Anhang-27/I/inhalt.html">
              BMF solidarity surcharge
            </a>
            <a className={linkClass} href="https://www.bundesregierung.de/breg-de/bundesregierung/bundeskanzleramt/beitragsgemessungsgrenzen-2386514">
              2026 contribution ceilings
            </a>
            <a className={linkClass} href="https://www.bundesgesundheitsministerium.de/beitraege#c12169">
              Health insurance rates
            </a>
          </div>
        </section>
      </section>
    </main>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-[42px] items-center gap-2 rounded-[7px] border border-[#d9e2df] bg-[#fbfdfc] px-2.5 py-[9px] text-sm font-bold text-[#33443f]">
      <input className="h-[17px] w-[17px] accent-[#2f7d6d]" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function Metric({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "default" | "green" | "amber";
}) {
  const toneClass = {
    default: "bg-white border-[#cdd8d3] text-[#1b2a26]",
    green: "bg-[#effaf5] border-[#afd9c9] text-[#236b5c]",
    amber: "bg-[#fff8e9] border-[#ead49e] text-[#92630f]",
  }[tone];

  return (
    <article className={`${cardClass} ${toneClass} grid min-h-[132px] gap-2 overflow-hidden p-3.5 sm:p-5`}>
      <span className="text-[0.88rem] font-extrabold uppercase text-[#60716d]">{label}</span>
      <strong className="text-[clamp(1.75rem,3vw,2.45rem)] leading-none tracking-normal">{value}</strong>
      <small className="text-[0.95rem] text-[#60716d]">{sub}</small>
    </article>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="grid min-h-11 grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[7px] border border-[#dbe4e0] bg-[#fbfdfc] px-3 py-2.5 text-[#42544f]">
      <span className="text-[#2f7d6d]">{icon}</span>
      <span>{label}</span>
      <strong className="text-right font-bold text-[#17211f] tabular-nums">{value}</strong>
    </div>
  );
}

function Row({ label, annual }: { label: string; annual: number }) {
  return (
    <div className="grid min-h-12 grid-cols-1 items-center gap-3 border-b border-[#dbe4e0] px-3.5 py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_160px_160px]">
      <span className="font-bold text-[#42544f]">{label}</span>
      <strong className="font-bold text-[#17211f] tabular-nums sm:text-right">{currencyPrecise.format(annual)}</strong>
      <em className="not-italic text-[#63756f] tabular-nums sm:text-right">{currencyPrecise.format(annual / 12)} / month</em>
    </div>
  );
}

export default App;
