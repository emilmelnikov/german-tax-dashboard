export type EntryMode = "gross" | "net";
export type Period = "monthly" | "yearly";
export type TaxClass = "I" | "II" | "III" | "IV" | "V" | "VI";
export type ChurchState = "none" | "bw-by" | "other";
export type HealthInsurance = "statutory" | "private";

export interface TaxInputs {
  entryMode: EntryMode;
  period: Period;
  amount: number;
  taxClass: TaxClass;
  children: number;
  churchState: ChurchState;
  ageOver23: boolean;
  inSaxony: boolean;
  healthInsurance: HealthInsurance;
  additionalHealthRate: number;
  privateHealthMonthly: number;
  pensionInsurance: boolean;
  unemploymentInsurance: boolean;
  nursingCareInsurance: boolean;
  annualTaxAllowance: number;
}

export interface ContributionBreakdown {
  pension: number;
  unemployment: number;
  health: number;
  nursingCare: number;
  privateHealth: number;
  total: number;
}

export interface TaxBreakdown {
  incomeTax: number;
  solidarity: number;
  churchTax: number;
  total: number;
}

export interface CalculationResult {
  inputAmountAnnual: number;
  grossAnnual: number;
  grossMonthly: number;
  netAnnual: number;
  netMonthly: number;
  taxableIncome: number;
  effectiveRate: number;
  marginalRate: number;
  contributions: ContributionBreakdown;
  taxes: TaxBreakdown;
  deductionsAnnual: number;
  employerCostAnnual: number;
}

// 2026 values checked against BMF LStH/PAP 2026 and federal social-insurance publications.
const BASIC_ALLOWANCE_2026 = 12348;
const EMPLOYEE_LUMP_SUM = 1230;
const SPECIAL_EXPENSES_LUMP_SUM = 36;
const SINGLE_PARENT_RELIEF = 4260;
const ADDITIONAL_CHILD_RELIEF = 240;
const SOLI_THRESHOLD_SINGLE = 20350;
const WAGE_TAX_CLASS_V_LOW = 14071;
const WAGE_TAX_CLASS_V_MID = 34939;
const WAGE_TAX_CLASS_V_TOP = 222260;
const UNEMPLOYMENT_PROVISION_CAP = 1900;

const SOCIAL_CEILINGS = {
  pensionAnnual: 101400,
  healthAnnual: 69750,
};

const roundCents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const roundDownCents = (value: number) => Math.floor((Math.max(0, value) + Number.EPSILON) * 100) / 100;

export function toAnnual(amount: number, period: Period): number {
  return Math.max(0, amount || 0) * (period === "monthly" ? 12 : 1);
}

function annualIncomeTaxSingle(taxableIncome: number): number {
  const x = Math.floor(Math.max(0, taxableIncome));

  if (x <= 12348) return 0;
  if (x <= 17799) {
    const y = (x - 12348) / 10000;
    return Math.floor((914.51 * y + 1400) * y);
  }
  if (x <= 69878) {
    const z = (x - 17799) / 10000;
    return Math.floor((173.1 * z + 2397) * z + 1034.87);
  }
  if (x <= 277825) {
    return Math.floor(0.42 * x - 11135.63);
  }
  return Math.floor(0.45 * x - 19470.38);
}

function taxClassMultiplier(taxClass: TaxClass): number {
  return taxClass === "III" ? 2 : 1;
}

function annualIncomeTax(taxableIncome: number, inputs: TaxInputs): number {
  if (inputs.taxClass === "III") {
    return annualIncomeTaxSingle(taxableIncome / 2) * 2;
  }

  if (inputs.taxClass === "V" || inputs.taxClass === "VI") {
    return annualWageTaxClassVOrVI(taxableIncome);
  }

  return annualIncomeTaxSingle(taxableIncome);
}

function annualWageTaxClassVOrVI(taxableIncome: number): number {
  const x = Math.floor(Math.max(0, taxableIncome));
  let tax = 0;

  if (x > WAGE_TAX_CLASS_V_MID) {
    tax = wageTaxClassVOrVIBase(WAGE_TAX_CLASS_V_MID);
    if (x > WAGE_TAX_CLASS_V_TOP) {
      tax = Math.floor(tax + (WAGE_TAX_CLASS_V_TOP - WAGE_TAX_CLASS_V_MID) * 0.42);
      tax = Math.floor(tax + (x - WAGE_TAX_CLASS_V_TOP) * 0.45);
    } else {
      tax = Math.floor(tax + (x - WAGE_TAX_CLASS_V_MID) * 0.42);
    }
    return tax;
  }

  tax = wageTaxClassVOrVIBase(x);
  if (x > WAGE_TAX_CLASS_V_LOW) {
    const cappedTax = Math.floor(wageTaxClassVOrVIBase(WAGE_TAX_CLASS_V_LOW) + (x - WAGE_TAX_CLASS_V_LOW) * 0.42);
    tax = Math.min(tax, cappedTax);
  }

  return tax;
}

function wageTaxClassVOrVIBase(taxableIncome: number): number {
  const x = Math.floor(Math.max(0, taxableIncome));
  const taxOn125Percent = annualIncomeTaxSingle(Math.floor(x * 1.25));
  const taxOn75Percent = annualIncomeTaxSingle(Math.floor(x * 0.75));
  const differenceTax = (taxOn125Percent - taxOn75Percent) * 2;
  const minimumTax = Math.floor(x * 0.14);
  return Math.max(minimumTax, differenceTax);
}

function estimateMarginalRate(taxableIncome: number, inputs: TaxInputs): number {
  const taxNow = annualIncomeTax(taxableIncome, inputs);
  const taxLater = annualIncomeTax(taxableIncome + 100, inputs);
  return Math.max(0, (taxLater - taxNow) / 100);
}

function solidaritySurcharge(incomeTax: number, taxClass: TaxClass): number {
  const threshold = SOLI_THRESHOLD_SINGLE * taxClassMultiplier(taxClass);
  if (incomeTax <= threshold) return 0;

  const fullSoli = incomeTax * 0.055;
  const taper = (incomeTax - threshold) * 0.119;
  return roundCents(Math.min(fullSoli, taper));
}

function churchTax(incomeTax: number, churchState: ChurchState): number {
  if (churchState === "none") return 0;
  return roundCents(incomeTax * (churchState === "bw-by" ? 0.08 : 0.09));
}

function employeeNursingRate(inputs: TaxInputs): number {
  let rate = inputs.inSaxony ? 2.3 : 1.8;
  if (inputs.ageOver23 && inputs.children === 0) rate += 0.6;
  if (inputs.children >= 2) rate -= Math.min(inputs.children, 5) - 1 === 0 ? 0 : 0.25 * (Math.min(inputs.children, 5) - 1);
  return Math.max(0, rate);
}

function socialContributions(grossAnnual: number, inputs: TaxInputs): ContributionBreakdown {
  const pensionBase = Math.min(grossAnnual, SOCIAL_CEILINGS.pensionAnnual);
  const healthBase = Math.min(grossAnnual, SOCIAL_CEILINGS.healthAnnual);
  const pension = inputs.pensionInsurance ? pensionBase * 0.093 : 0;
  const unemployment = inputs.unemploymentInsurance ? pensionBase * 0.013 : 0;
  const health =
    inputs.healthInsurance === "statutory" ? healthBase * ((7.3 + inputs.additionalHealthRate / 2) / 100) : 0;
  const nursingCare =
    inputs.nursingCareInsurance && inputs.healthInsurance === "statutory" ? healthBase * (employeeNursingRate(inputs) / 100) : 0;
  const privateHealth = inputs.healthInsurance === "private" ? Math.max(0, inputs.privateHealthMonthly) * 12 : 0;
  const total = pension + unemployment + health + nursingCare + privateHealth;

  return {
    pension: roundCents(pension),
    unemployment: roundCents(unemployment),
    health: roundCents(health),
    nursingCare: roundCents(nursingCare),
    privateHealth: roundCents(privateHealth),
    total: roundCents(total),
  };
}

function employerCost(grossAnnual: number, inputs: TaxInputs): number {
  const pensionBase = Math.min(grossAnnual, SOCIAL_CEILINGS.pensionAnnual);
  const healthBase = Math.min(grossAnnual, SOCIAL_CEILINGS.healthAnnual);
  const pension = inputs.pensionInsurance ? pensionBase * 0.093 : 0;
  const unemployment = inputs.unemploymentInsurance ? pensionBase * 0.013 : 0;
  const health =
    inputs.healthInsurance === "statutory" ? healthBase * ((7.3 + inputs.additionalHealthRate / 2) / 100) : 0;
  const nursingRate = inputs.inSaxony ? 1.3 : 1.8;
  const nursing =
    inputs.nursingCareInsurance && inputs.healthInsurance === "statutory" ? healthBase * (nursingRate / 100) : 0;
  return roundCents(grossAnnual + pension + unemployment + health + nursing);
}

function provisionDeduction(grossAnnual: number, inputs: TaxInputs): number {
  const pensionBase = Math.min(grossAnnual, SOCIAL_CEILINGS.pensionAnnual);
  const healthBase = Math.min(grossAnnual, SOCIAL_CEILINGS.healthAnnual);
  const pensionProvision = inputs.pensionInsurance ? roundDownCents(pensionBase * 0.093) : 0;

  const healthCareProvision =
    inputs.healthInsurance === "statutory"
      ? roundDownCents(healthBase * ((7 + inputs.additionalHealthRate / 2 + employeeNursingRate(inputs)) / 100))
      : inputs.taxClass === "VI"
        ? 0
        : roundDownCents(Math.max(0, inputs.privateHealthMonthly) * 12);

  let provision = Math.ceil(pensionProvision + healthCareProvision);

  if (inputs.unemploymentInsurance && inputs.taxClass !== "VI") {
    const unemploymentProvision = roundDownCents(pensionBase * 0.013);
    const cappedHealthCareAndUnemployment = Math.min(
      UNEMPLOYMENT_PROVISION_CAP,
      roundDownCents(healthCareProvision + unemploymentProvision),
    );
    provision = Math.max(provision, Math.ceil(pensionProvision + cappedHealthCareAndUnemployment));
  }

  return provision;
}

function tableAllowances(grossAnnual: number, inputs: TaxInputs): number {
  if (inputs.taxClass === "VI") return 0;

  const employeeLumpSum = Math.min(Math.max(0, grossAnnual), EMPLOYEE_LUMP_SUM);
  const classRelief =
    inputs.taxClass === "II" ? SINGLE_PARENT_RELIEF + Math.max(0, inputs.children - 1) * ADDITIONAL_CHILD_RELIEF : 0;

  return employeeLumpSum + SPECIAL_EXPENSES_LUMP_SUM + classRelief;
}

function taxableIncome(grossAnnual: number, inputs: TaxInputs): number {
  const taxable =
    grossAnnual - tableAllowances(grossAnnual, inputs) - provisionDeduction(grossAnnual, inputs) - Math.max(0, inputs.annualTaxAllowance);
  return roundCents(Math.max(0, taxable));
}

function childAllowanceForSurcharge(inputs: TaxInputs): number {
  if (inputs.taxClass === "V" || inputs.taxClass === "VI" || inputs.children <= 0) return 0;

  const allowancePerChild = inputs.taxClass === "IV" ? 4878 : 9756;
  return Math.max(0, inputs.children) * allowancePerChild;
}

function surchargeTaxBase(taxable: number, inputs: TaxInputs): number {
  return annualIncomeTax(Math.max(0, taxable - childAllowanceForSurcharge(inputs)), inputs);
}

export function calculateFromGross(grossAnnual: number, inputs: TaxInputs): CalculationResult {
  const safeGrossAnnual = Math.max(0, grossAnnual || 0);
  const contributions = socialContributions(safeGrossAnnual, inputs);
  const taxable = taxableIncome(safeGrossAnnual, inputs);
  const incomeTax = annualIncomeTax(taxable, inputs);
  const annexTaxBase = surchargeTaxBase(taxable, inputs);
  const solidarity = solidaritySurcharge(annexTaxBase, inputs.taxClass);
  const church = churchTax(annexTaxBase, inputs.churchState);
  const taxTotal = roundCents(incomeTax + solidarity + church);
  const netAnnual = roundCents(safeGrossAnnual - contributions.total - taxTotal);

  return {
    inputAmountAnnual: toAnnual(inputs.amount, inputs.period),
    grossAnnual: roundCents(safeGrossAnnual),
    grossMonthly: roundCents(safeGrossAnnual / 12),
    netAnnual,
    netMonthly: roundCents(netAnnual / 12),
    taxableIncome: taxable,
    effectiveRate: safeGrossAnnual > 0 ? (safeGrossAnnual - netAnnual) / safeGrossAnnual : 0,
    marginalRate: estimateMarginalRate(taxable, inputs),
    contributions,
    taxes: {
      incomeTax: roundCents(incomeTax),
      solidarity,
      churchTax: church,
      total: taxTotal,
    },
    deductionsAnnual: roundCents(contributions.total + taxTotal),
    employerCostAnnual: employerCost(safeGrossAnnual, inputs),
  };
}

export function calculate(inputs: TaxInputs): CalculationResult {
  const targetAnnual = toAnnual(inputs.amount, inputs.period);
  if (inputs.entryMode === "gross") {
    return calculateFromGross(targetAnnual, inputs);
  }

  return calculateFromGross(findGrossForNet(targetAnnual, inputs), inputs);
}

export function findGrossForNet(targetNetAnnual: number, inputs: TaxInputs): number {
  if (targetNetAnnual <= 0) return 0;

  let low = 0;
  let high = Math.max(50000, targetNetAnnual * 2);

  while (calculateFromGross(high, inputs).netAnnual < targetNetAnnual && high < 5000000) {
    high *= 1.5;
  }

  for (let i = 0; i < 80; i += 1) {
    const mid = (low + high) / 2;
    const result = calculateFromGross(mid, inputs);
    if (result.netAnnual < targetNetAnnual) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return roundCents(high);
}

export const defaultInputs: TaxInputs = {
  entryMode: "gross",
  period: "monthly",
  amount: 5000,
  taxClass: "I",
  children: 0,
  churchState: "none",
  ageOver23: true,
  inSaxony: false,
  healthInsurance: "statutory",
  additionalHealthRate: 2.9,
  privateHealthMonthly: 650,
  pensionInsurance: true,
  unemploymentInsurance: true,
  nursingCareInsurance: true,
  annualTaxAllowance: 0,
};
