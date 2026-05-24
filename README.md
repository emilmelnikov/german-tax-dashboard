# German Income Tax Dashboard

A single-page TypeScript app for estimating German gross/net salary, payroll taxes, social-security deductions, and reverse net-to-gross salary. Built with Vite, React, TypeScript, Tailwind CSS, and Recharts.

## Sources and Assumptions

The calculator uses reputable 2026 online sources for the core parameters:

- German income-tax tariff formula: Bundesministerium der Finanzen, LStH 2026, § 32a Einkommensteuertarif.
- Wage-tax payroll method for allowances, Vorsorgepauschale, and tax classes V/VI: Bundesministerium der Finanzen, Programmablaufplan 2026, Anlage 1.
- Solidarity surcharge rate, exemption threshold, and taper logic: Bundesministerium der Finanzen, Solidaritätszuschlaggesetz 1995.
- 2026 social-security contribution ceilings: Bundesregierung, Rechengrößen in der Sozialversicherung.
- Health-insurance contribution rate, 2026 health contribution ceiling, and average additional contribution: Bundesministerium für Gesundheit.
- Pension, unemployment, health, and nursing-care contribution rates: Deutsche Rentenversicherung current social-security values.

The app is an estimator, not official payroll software. It applies the 2026 annual income-tax formula to an estimated taxable income, subtracts simplified employee deductions, and approximates tax classes V/VI because exact German payroll withholding uses the official PAP procedure and spouse-specific data.

## Development

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```
