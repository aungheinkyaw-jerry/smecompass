import { useState, type FormEvent, type ReactNode } from 'react'
import type { BusinessGoal, BusinessInput, Industry } from '../types'
import { BUSINESS_GOALS, INDUSTRIES } from '../lib/demo'

interface BusinessFormProps {
  initial?: BusinessInput | null
  onSubmit: (data: BusinessInput) => void
  onBack: () => void
}

const emptyForm: BusinessInput = {
  businessName: '',
  industry: 'Food & Beverage',
  employees: 5,
  monthlyRevenue: 0,
  monthlyExpenses: 0,
  cashAvailable: 0,
  outstandingPayments: 0,
  mainGoal: 'Improve cash flow',
}

export function BusinessForm({ initial, onSubmit, onBack }: BusinessFormProps) {
  const [form, setForm] = useState<BusinessInput>(initial ?? emptyForm)
  const [error, setError] = useState<string | null>(null)

  function update<K extends keyof BusinessInput>(key: K, value: BusinessInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.businessName.trim()) {
      setError('Please enter your business name.')
      return
    }
    if (form.monthlyRevenue <= 0) {
      setError('Monthly revenue should be greater than zero.')
      return
    }
    if (form.monthlyExpenses < 0 || form.cashAvailable < 0 || form.outstandingPayments < 0) {
      setError('Amounts cannot be negative.')
      return
    }
    setError(null)
    onSubmit({
      ...form,
      businessName: form.businessName.trim(),
      employees: Math.max(1, Math.round(form.employees)),
    })
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="animate-fade-up">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 text-sm text-muted transition hover:text-accent"
        >
          ← Back
        </button>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Business Check-In
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Share a simple snapshot. SME Compass will turn it into clear insights
          and next steps — no complex accounting needed.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-2xl border border-line bg-panel/80 p-5 sm:p-7"
        >
          <Field label="Business name">
            <input
              required
              value={form.businessName}
              onChange={(e) => update('businessName', e.target.value)}
              placeholder="e.g. Golden Bean Coffee"
              className="field-input"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Industry">
              <select
                value={form.industry}
                onChange={(e) => update('industry', e.target.value as Industry)}
                className="field-input"
              >
                {INDUSTRIES.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Number of employees">
              <input
                type="number"
                min={1}
                value={form.employees || ''}
                onChange={(e) => update('employees', Number(e.target.value) || 0)}
                className="field-input"
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <MoneyField
              label="Monthly revenue (MMK)"
              value={form.monthlyRevenue}
              onChange={(v) => update('monthlyRevenue', v)}
            />
            <MoneyField
              label="Monthly expenses (MMK)"
              value={form.monthlyExpenses}
              onChange={(v) => update('monthlyExpenses', v)}
            />
            <MoneyField
              label="Cash available (MMK)"
              value={form.cashAvailable}
              onChange={(v) => update('cashAvailable', v)}
            />
            <MoneyField
              label="Outstanding customer payments (MMK)"
              value={form.outstandingPayments}
              onChange={(v) => update('outstandingPayments', v)}
            />
          </div>

          <Field label="Main business goal">
            <select
              value={form.mainGoal}
              onChange={(e) => update('mainGoal', e.target.value as BusinessGoal)}
              className="field-input"
            >
              {BUSINESS_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </Field>

          {error && (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-accent font-semibold text-ink transition hover:bg-accent-dim sm:w-auto sm:px-8"
          >
            Generate Insights
          </button>
        </form>
      </div>

      <style>{`
        .field-input {
          width: 100%;
          height: 2.75rem;
          border-radius: 0.75rem;
          border: 1px solid #243044;
          background: #0c111a;
          color: #e8eef8;
          padding: 0 0.9rem;
          outline: none;
        }
        .field-input:focus {
          border-color: color-mix(in oklab, #2dd4bf 55%, #243044);
          box-shadow: 0 0 0 3px rgba(45, 212, 191, 0.12);
        }
      `}</style>
    </section>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span>
      {children}
    </label>
  )
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={0}
        step={1000}
        value={value || ''}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="field-input"
        placeholder="0"
      />
    </Field>
  )
}
