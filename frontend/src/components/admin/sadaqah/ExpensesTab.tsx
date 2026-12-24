import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { deviceYmd } from '@bustandeen/core';
import { BTN_PRIMARY, CARD } from '../../bustanStyles.js';
import { ADMIN_INPUT_SM, BTN_DANGER } from '../adminParts.js';
import { useAddExpense, useDeleteExpense, useExpenses } from '../../../hooks/useAdminSadaqah.js';
import { askAdmin } from '../../../store/useAdminConfirmStore.js';
import { ExportButton } from '../ExportButton.js';
import { QueryState } from '../QueryState.js';

export function ExpensesTab({ isServant }: { isServant: boolean }) {
  const { t } = useTranslation();
  const query = useExpenses();
  const expenses = query.data;
  const [expForm, setExpForm] = useState({
    date: deviceYmd(),
    amount: '',
    description: '',
  });
  const addExpense = useAddExpense();
  const deleteExpense = useDeleteExpense();
  const totalExpenses = expenses?.reduce((sum, e) => sum + e.amount, 0) ?? 0;

  // Number('') is 0, so an empty amount must be refused before it is read as a cost of 0.
  const amount = expForm.amount.trim() === '' ? NaN : Number(expForm.amount);
  const canSave = !!expForm.date && !!expForm.description.trim() && amount > 0;
  const saveExpense = () => {
    if (!canSave) return;
    addExpense.mutate(
      { date: expForm.date, amount, description: expForm.description.trim() },
      {
        onSuccess: () => setExpForm({ date: deviceYmd(), amount: '', description: '' }),
      }
    );
  };
  const askToDelete = async (e: { _id: string; amount: number; description: string }) => {
    const yes = await askAdmin({
      title: 'Delete this cost?',
      message: `${e.amount.toLocaleString()} BDT, ${e.description}. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (yes) deleteExpense.mutate(e._id);
  };

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-white font-bold text-sm uppercase tracking-widest text-white/70">
          {t('adminSadaqah.expensesTitle', 'Project costs')}
        </h2>
        <p className="text-white/70 text-xs mt-0.5">
          {t(
            'adminSadaqah.expensesNote',
            'Internal record only, never shown publicly. This is also what the Analytics tab sums to auto-calculate a quarter\'s "spent" figure.'
          )}
        </p>
      </div>
      {isServant && !!expenses?.length && <ExportButton what="costs" />}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className={`${CARD} p-4 space-y-2`}>
          <QueryState
            query={query}
            what="the costs"
            empty={expenses?.length === 0 && t('adminSadaqah.noExpenses', 'No costs recorded yet.')}
          />
          {expenses?.map((e) => (
            <div
              key={e._id}
              className="flex items-center justify-between gap-3 border-b border-brand-border/60 pb-2 last:border-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="text-white font-bold text-sm">
                  {e.amount.toLocaleString()} <span className="text-xs text-white/70">BDT</span>
                </p>
                <p className="text-white/70 text-xs truncate">
                  {e.date.slice(0, 10)} · {e.description}
                </p>
              </div>
              {isServant && (
                <button
                  onClick={() => askToDelete(e)}
                  disabled={deleteExpense.isPending}
                  className={`${BTN_DANGER} shrink-0`}
                >
                  {t('adminSadaqah.delete', 'Delete')}
                </button>
              )}
            </div>
          ))}
          {!!expenses?.length && (
            <p className="text-white/70 text-xs font-bold pt-1">
              {t('adminSadaqah.totalCosts', 'Total: {{amount}} BDT', {
                amount: totalExpenses.toLocaleString(),
              })}
            </p>
          )}
        </div>

        <div className={`${CARD} p-4 space-y-2 h-fit`}>
          <p className="text-white/70 text-xs font-bold">
            {t('adminSadaqah.addExpense', 'Record a cost')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={expForm.date}
              aria-label="Date"
              onChange={(e) => setExpForm((f) => ({ ...f, date: e.target.value }))}
              className={ADMIN_INPUT_SM}
            />
            <input
              type="number"
              value={expForm.amount}
              onChange={(e) => setExpForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder={t('adminSadaqah.amountBdt', 'Amount (BDT)')}
              aria-label={t('adminSadaqah.amountBdt', 'Amount (BDT)')}
              className={ADMIN_INPUT_SM}
            />
          </div>
          <input
            value={expForm.description}
            onChange={(e) => setExpForm((f) => ({ ...f, description: e.target.value }))}
            placeholder={t('adminSadaqah.expenseDescPlaceholder', 'e.g. Server hosting, September')}
            aria-label={t('adminSadaqah.expenseDescPlaceholder', 'e.g. Server hosting, September')}
            className={`${ADMIN_INPUT_SM} w-full`}
          />
          <button
            onClick={saveExpense}
            disabled={!canSave || addExpense.isPending}
            className={BTN_PRIMARY}
          >
            {t('adminSadaqah.save', 'Save')}
          </button>
        </div>
      </div>
    </section>
  );
}
