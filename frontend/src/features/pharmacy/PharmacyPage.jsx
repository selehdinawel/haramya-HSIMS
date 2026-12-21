import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pill, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

const PHARMACY_COPY = {
  en: {
    refresh: 'Refresh',
    dismiss: 'Dismiss',
    prescriptionsTab: (count) => `Prescriptions (${count})`,
    inventoryTab: (count) => `Medicine Inventory (${count})`,
    loadingRx: 'Loading prescriptions from Supabase...',
    noRx: 'No prescriptions found.',
    unknownPatient: 'Unknown Patient',
    prescribedAt: 'Prescribed',
    medicineFallback: 'Medicine',
    doseLabel: 'Dose:',
    prescribedQtyLabel: 'Prescribed:',
    dispenseBtn: (qty) => `Dispense (${qty})`,
    colMedicine: 'Medicine',
    colStrengthForm: 'Strength & Form',
    colStock: 'Stock',
    colReorderLevel: 'Reorder Level',
    colActions: 'Actions',
    restockBtn: '+50 Restock',
    cancelBtn: 'Cancel',
    dispenseModalTitle: 'Record Medicine Dispensing',
    qtyDispensedLabel: 'Quantity Dispensed *',
    instructionsGivenLabel: 'Instructions Given to Patient',
    dispensingBtn: 'Dispensing...',
    confirmDispenseBtn: 'Confirm Dispensing',
    addMedModalTitle: 'Add Approved Medicine',
    medNameLabel: 'Medicine Name *',
    strengthLabel: 'Strength *',
    strengthPlaceholder: 'e.g. 500 mg',
    formLabel: 'Form *',
    initialStockLabel: 'Initial Stock',
    reorderLevelLabel: 'Reorder Level',
    addingMedBtn: 'Adding...',
    addMedSubmitBtn: 'Add Medicine',
    loadErr: 'Failed to load pharmacy data from Supabase.',
    minQtyErr: 'Quantity dispensed must be at least 1.',
    dispensedMsg: (qty, name) => `Dispensed ${qty} units of ${name}.`,
    defaultMedName: 'medicine',
    dispenseErr: 'Failed to dispense medicine.',
    addedMedMsg: (name) => `Added ${name} to approved medicine inventory.`,
    addMedErr: 'Failed to add medicine.',
    restockedMsg: (delta, name) => `Added +${delta} to ${name} stock.`,
    restockErr: 'Failed to restock medicine.',
  },
  am: {
    refresh: 'አድስ',
    dismiss: 'ዝጋ',
    prescriptionsTab: (count) => `ማዘዣዎች (${count})`,
    inventoryTab: (count) => `የመድሃኒት ክምችት (${count})`,
    loadingRx: 'የመድሃኒት ማዘዣዎች ከSupabase በመጫን ላይ...',
    noRx: 'የተመዘገበ የመድሃኒት ማዘዣ አልተገኘም።',
    unknownPatient: 'ያልታወቀ ታካሚ',
    prescribedAt: 'የታዘዘበት ቀን፦',
    medicineFallback: 'መድሃኒት',
    doseLabel: 'መጠን፦',
    prescribedQtyLabel: 'የታዘዘ ብዛት፦',
    dispenseBtn: (qty) => `ስጥ (${qty})`,
    colMedicine: 'መድሃኒት',
    colStrengthForm: 'መጠን እና አይነት',
    colStock: 'ክምችት',
    colReorderLevel: 'የማዘዣ ደረጃ',
    colActions: 'ድርጊቶች',
    restockBtn: '+50 ጨምር',
    cancelBtn: 'ሰርዝ',
    dispenseModalTitle: 'የመድሃኒት አሰጣጥ መዝግብ',
    qtyDispensedLabel: 'የተሰጠ ብዛት *',
    instructionsGivenLabel: 'ለታካሚው የተሰጠ መመሪያ',
    dispensingBtn: 'በመስጠት ላይ...',
    confirmDispenseBtn: 'መስጠቱን አረጋግጥ',
    addMedModalTitle: 'የተፈቀደ መድሃኒት ጨምር',
    medNameLabel: 'የመድሃኒት ስም *',
    strengthLabel: 'መጠን (Strength) *',
    strengthPlaceholder: 'ለምሳሌ 500 mg',
    formLabel: 'ቅጽ / አይነት (Form) *',
    initialStockLabel: 'የመጀመሪያ ክምችት',
    reorderLevelLabel: 'ድጋሚ ማዘዣ ደረጃ',
    addingMedBtn: 'በመጨመር ላይ...',
    addMedSubmitBtn: 'መድሃኒት ጨምር',
    loadErr: 'የፋርማሲ መረጃን ከSupabase መጫን አልተቻለም።',
    minQtyErr: 'የሚሰጠው ብዛት ቢያንስ 1 መሆን አለበት።',
    dispensedMsg: (qty, name) => `${qty} ${name} በተሳካ ሁኔታ ተሰጥቷል።`,
    defaultMedName: 'መድሃኒት',
    dispenseErr: 'መድሃኒቱን መስጠት አልተቻለም።',
    addedMedMsg: (name) => `${name} በተፈቀደው የመድሃኒት ክምችት ውስጥ ተጨምሯል።`,
    addMedErr: 'መድሃኒት መጨመር አልተቻለም።',
    restockedMsg: (delta, name) => `በ${name} ክምችት ላይ +${delta} ተጨምሯል።`,
    restockErr: 'ክምችቱን ማደስ አልተቻለም።',
  },
  om: {
    refresh: 'Haaromsi',
    dismiss: 'Cufi',
    prescriptionsTab: (count) => `Ajaja Qorichaa (${count})`,
    inventoryTab: (count) => `Kuusaa Qorichaa (${count})`,
    loadingRx: 'Ajajni qorichaa Supabase irraa fe’aa jira...',
    noRx: 'Ajajni qorichaa hin argamne.',
    unknownPatient: 'Dhukkubsataa Hin Beekamne',
    prescribedAt: 'Kan Ajajame:',
    medicineFallback: 'Qoricha',
    doseLabel: 'Hamma:',
    prescribedQtyLabel: 'Baay’ina Ajajame:',
    dispenseBtn: (qty) => `Kenni (${qty})`,
    colMedicine: 'Qoricha',
    colStrengthForm: 'Hamma fi Gosa',
    colStock: 'Kuusaa',
    colReorderLevel: 'Sadarkaa Irra Deebiin Ajajuu',
    colActions: 'Gochawwan',
    restockBtn: '+50 Dabali',
    cancelBtn: 'Haqi',
    dispenseModalTitle: 'Kenniinsa Qorichaa Galmeessi',
    qtyDispensedLabel: 'Baay’ina Kenname *',
    instructionsGivenLabel: 'Qajeelfama Dhukkubsataaf Kenname',
    dispensingBtn: 'Kennamee jira...',
    confirmDispenseBtn: 'Kenniinsa Mirkaneessi',
    addMedModalTitle: 'Qoricha Hayyamame Dabali',
    medNameLabel: 'Maqaa Qorichaa *',
    strengthLabel: 'Hamma *',
    strengthPlaceholder: 'fkn 500 mg',
    formLabel: 'Gosa / Bifa *',
    initialStockLabel: 'Kuusaa Jalqabaa',
    reorderLevelLabel: 'Sadarkaa Irra Deebiin Ajajuu',
    addingMedBtn: 'Dabalaa jira...',
    addMedSubmitBtn: 'Qoricha Dabali',
    loadErr: 'Odeeffannoo faarmaasii Supabase irraa fe’uun hin danda’amne.',
    minQtyErr: 'Baay’inni kennamu yoo xiqqaate 1 ta’uu qaba.',
    dispensedMsg: (qty, name) => `Qoricha ${name} ${qty} kennameera.`,
    defaultMedName: 'qoricha',
    dispenseErr: 'Qoricha kennuun hin danda’amne.',
    addedMedMsg: (name) => `${name} gara kuusaa qorichaa hayyamameetti dabalameera.`,
    addMedErr: 'Qoricha dabalachuun hin danda’amne.',
    restockedMsg: (delta, name) => `Kuusaa ${name} irratti +${delta} dabalameera.`,
    restockErr: 'Kuusaa haaromsuun hin danda’amne.',
  },
};

export function PharmacyPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { t, language = 'am' } = useLanguage();
  const copy = PHARMACY_COPY[language] || PHARMACY_COPY.am;

  const [tab, setTab] = useState('PRESCRIPTIONS');
  const [prescriptions, setPrescriptions] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [dispenseItem, setDispenseItem] = useState(null);
  const [dispenseForm, setDispenseForm] = useState({
    quantity_dispensed: 1,
    instructions_given: '',
    notes: '',
  });
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [medForm, setMedForm] = useState({
    name: '',
    strength: '',
    form: 'Tablet',
    stock_quantity: 100,
    reorder_level: 20,
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const normalizePrescriptionRow = (rx) => {
    const rxId = rx.prescription_id || rx.id;
    const patient =
      rx.patient ||
      rx.consultation?.visit?.patient ||
      rx.visit?.patient ||
      null;
    const rawItems = Array.isArray(rx.items) ? rx.items : rx.prescription_items || [];
    const items = rawItems.map((item) => ({
      ...item,
      prescription_item_id: item.prescription_item_id || item.id,
      dispensedQty: Number(item.dispensed_qty ?? item.dispensed_quantity ?? item.dispensedQty ?? 0),
      quantity: Number(item.quantity ?? 0),
    }));

    return {
      ...rx,
      prescription_id: rxId,
      prescribed_date: rx.prescribed_date || rx.created_at,
      patient,
      items,
    };
  };

  const normalizeMedicineRow = (med) => ({
    ...med,
    medicine_id: med.medicine_id || med.id,
    stock_quantity: Number(med.stock_quantity ?? 0),
    reorder_level: Number(med.reorder_level ?? 0),
  });

  const loadPharmacyData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setPrescriptions(store.listPrescriptions(user));
      setMedicines(store.listMedicines(user));
      return;
    }

    setLoading(true);
    setError('');
    try {
      const rxQuery = supabase
        .from('prescriptions')
        .select(
          '*, consultation:consultations(consult_id, visit_id, visit:visits(visit_id, patient_id, patient:patients(patient_id, patient_number, full_name))), items:prescription_items(*, medicine:medicines(*))'
        )
        .order('prescription_id', { ascending: false })
        .limit(50);

      const medQuery = supabase
        .from('medicines')
        .select('*')
        .order('name', { ascending: true });

      const [{ data: rxData, error: rxErr }, { data: medData, error: medErr }] = await Promise.all([
        rxQuery,
        medQuery,
      ]);

      if (rxErr) throw rxErr;
      if (medErr) throw medErr;

      setPrescriptions((rxData || []).map(normalizePrescriptionRow));
      setMedicines((medData || []).map(normalizeMedicineRow));
    } catch (err) {
      setError(err.message || copy.loadErr);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, store, user, copy.loadErr]);

  useEffect(() => {
    loadPharmacyData();
  }, [loadPharmacyData]);

  const handleDispense = async (e) => {
    e.preventDefault();
    if (!dispenseItem) return;
    setError('');

    const qtyToDispense = Number(dispenseForm.quantity_dispensed);
    if (!qtyToDispense || qtyToDispense < 1) {
      setError(copy.minQtyErr);
      return;
    }

    const medLabel = dispenseItem.medicine?.name || copy.defaultMedName;

    if (!isSupabaseMode || !supabase) {
      try {
        store.dispensePrescriptionItem(user, {
          prescription_item_id: dispenseItem.prescription_item_id,
          quantity_dispensed: qtyToDispense,
          instructions_given: dispenseForm.instructions_given,
          notes: dispenseForm.notes,
        });
        setFeedback(copy.dispensedMsg(qtyToDispense, medLabel));
        setDispenseItem(null);
        loadPharmacyData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    setSubmitting(true);
    try {
      const itemId = dispenseItem.prescription_item_id;
      const medId = dispenseItem.medicine?.medicine_id || dispenseItem.medicine_id;

      if (medId) {
        const currentMed = medicines.find((m) => m.medicine_id === medId);
        if (currentMed) {
          const nextStock = Math.max(0, currentMed.stock_quantity - qtyToDispense);
          const { error: medUpdErr } = await supabase
            .from('medicines')
            .update({ stock_quantity: nextStock })
            .eq('medicine_id', medId);

          if (medUpdErr) throw medUpdErr;
        }
      }

      const parentRx = prescriptions.find((rx) =>
        rx.items.some((it) => it.prescription_item_id === itemId)
      );

      const currentDispensed = Number(dispenseItem.dispensedQty || 0);
      const totalDispensedForItem = currentDispensed + qtyToDispense;
      const prescribedQty = Number(dispenseItem.quantity || 0);

      if (parentRx?.prescription_id) {
        const allItemsFulfilled = parentRx.items.every((it) => {
          if (it.prescription_item_id === itemId) {
            return totalDispensedForItem >= Number(it.quantity || 0);
          }
          return Number(it.dispensedQty || 0) >= Number(it.quantity || 0);
        });

        const nextStatus =
          allItemsFulfilled || totalDispensedForItem >= prescribedQty
            ? 'DISPENSED'
            : 'PARTIALLY_DISPENSED';

        const { error: rxUpdErr } = await supabase
          .from('prescriptions')
          .update({ status: nextStatus })
          .eq('prescription_id', parentRx.prescription_id);

        if (rxUpdErr) throw rxUpdErr;
      }

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'DISPENSE_MEDICINE',
        table_name: 'prescription_items',
        record_id: itemId,
        safe_metadata: {
          prescription_id: parentRx?.prescription_id || dispenseItem.prescription_id || null,
          medicine_id: medId || null,
          quantity_dispensed: qtyToDispense,
          instructions_given: dispenseForm.instructions_given.trim() || null,
        },
      });

      setFeedback(copy.dispensedMsg(qtyToDispense, medLabel));
      setDispenseItem(null);
      await loadPharmacyData();
    } catch (err) {
      setError(err.message || copy.dispenseErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();
    setError('');

    if (!isSupabaseMode || !supabase) {
      try {
        store.addOrRestockMedicine(user, medForm);
        setFeedback(copy.addedMedMsg(medForm.name));
        setMedModalOpen(false);
        setMedForm({ name: '', strength: '', form: 'Tablet', stock_quantity: 100, reorder_level: 20 });
        loadPharmacyData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    setSubmitting(true);
    try {
      const { data: created, error: insErr } = await supabase
        .from('medicines')
        .insert({
          name: medForm.name.trim(),
          strength: medForm.strength.trim(),
          form: medForm.form.trim(),
          stock_quantity: Number(medForm.stock_quantity) || 0,
          reorder_level: Number(medForm.reorder_level) || 0,
        })
        .select()
        .single();

      if (insErr) throw insErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'ADD_MEDICINE',
        table_name: 'medicines',
        record_id: created.medicine_id || created.id,
        safe_metadata: {
          name: medForm.name.trim(),
          stock_quantity: Number(medForm.stock_quantity) || 0,
        },
      });

      setFeedback(copy.addedMedMsg(medForm.name));
      setMedModalOpen(false);
      setMedForm({ name: '', strength: '', form: 'Tablet', stock_quantity: 100, reorder_level: 20 });
      await loadPharmacyData();
    } catch (err) {
      setError(err.message || copy.addMedErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestockMedicine = async (med, delta = 50) => {
    setError('');
    const medId = med.medicine_id;

    if (!isSupabaseMode || !supabase) {
      store.addOrRestockMedicine(user, { medicine_id: medId, stock_delta: delta });
      loadPharmacyData();
      return;
    }

    setSubmitting(true);
    try {
      const nextStock = Number(med.stock_quantity || 0) + delta;
      const { error: updErr } = await supabase
        .from('medicines')
        .update({ stock_quantity: nextStock })
        .eq('medicine_id', medId);

      if (updErr) throw updErr;

      await supabase.from('audit_logs').insert({
        actor_id: user.user_id,
        action: 'RESTOCK_MEDICINE',
        table_name: 'medicines',
        record_id: medId,
        safe_metadata: { stock_delta: delta, new_stock: nextStock },
      });

      setFeedback(copy.restockedMsg(delta, med.name));
      await loadPharmacyData();
    } catch (err) {
      setError(err.message || copy.restockErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('pharmacy.title')}
        description={t('pharmacy.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadPharmacyData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {copy.refresh}
            </button>
            {can('MANAGE_MEDICINES') && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMedModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                {t('pharmacy.addMedicine')}
              </button>
            )}
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback}
          </span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs font-semibold underline">
            {copy.dismiss}
          </button>
        </div>
      )}

      {error && !dispenseItem && !medModalOpen && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="mb-5 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('PRESCRIPTIONS')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold border ${
            tab === 'PRESCRIPTIONS'
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
              : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
          }`}
        >
          {copy.prescriptionsTab(prescriptions.length)}
        </button>
        <button
          type="button"
          onClick={() => setTab('INVENTORY')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold border ${
            tab === 'INVENTORY'
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
              : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
          }`}
        >
          {copy.inventoryTab(medicines.length)}
        </button>
      </div>

      {tab === 'PRESCRIPTIONS' ? (
        <div className="space-y-4">
          {prescriptions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {loading ? copy.loadingRx : copy.noRx}
            </div>
          ) : (
            prescriptions.map((rx) => (
              <div
                key={rx.prescription_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {rx.patient?.full_name || copy.unknownPatient}
                    </span>
                    <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {rx.patient?.patient_number}
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {copy.prescribedAt} {rx.prescribed_date ? formatDateTime(rx.prescribed_date) : '—'}
                    </p>
                  </div>
                  <StatusBadge status={rx.status} />
                </div>

                <div className="mt-3 space-y-2">
                  {rx.items.map((item) => {
                    const remaining = Math.max(0, item.quantity - item.dispensedQty);
                    return (
                      <div
                        key={item.prescription_item_id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Pill className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                            {item.medicine?.name || copy.medicineFallback}{' '}
                            {item.medicine?.strength ? `(${item.medicine.strength} ${item.medicine.form || ''})` : ''}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {copy.doseLabel} {item.dose} • {item.frequency} • {item.duration} • {copy.prescribedQtyLabel} {item.quantity}
                          </p>
                        </div>
                        {can('DISPENSE_MEDICINE') && item.quantity > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setError('');
                              setDispenseItem(item);
                              setDispenseForm({
                                quantity_dispensed: remaining > 0 ? remaining : item.quantity,
                                instructions_given: item.instructions || '',
                                notes: '',
                              });
                            }}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 shrink-0"
                          >
                            {copy.dispenseBtn(item.quantity)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">{copy.colMedicine}</th>
                <th className="px-5 py-3">{copy.colStrengthForm}</th>
                <th className="px-5 py-3">{copy.colStock}</th>
                <th className="px-5 py-3">{copy.colReorderLevel}</th>
                <th className="px-5 py-3 text-right">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {medicines.map((m) => {
                const isLow = m.stock_quantity <= m.reorder_level;
                return (
                  <tr key={m.medicine_id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{m.name}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {m.strength} • {m.form}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isLow ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isLow && <AlertTriangle className="h-3 w-3" />}
                        {m.stock_quantity}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">{m.reorder_level}</td>
                    <td className="px-5 py-3 text-right">
                      {can('MANAGE_MEDICINES') && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleRestockMedicine(m, 50)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50"
                        >
                          {copy.restockBtn}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Dispense Modal */}
      <Modal
        open={Boolean(dispenseItem)}
        onClose={() => setDispenseItem(null)}
        title={copy.dispenseModalTitle}
        subtitle={dispenseItem ? `${dispenseItem.medicine?.name || ''} (${dispenseItem.medicine?.strength || ''})` : ''}
        maxWidth="max-w-md"
      >
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleDispense} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.qtyDispensedLabel}
            </label>
            <input
              type="number"
              min="1"
              required
              value={dispenseForm.quantity_dispensed}
              onChange={(e) => setDispenseForm({ ...dispenseForm, quantity_dispensed: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.instructionsGivenLabel}
            </label>
            <textarea
              rows={2}
              value={dispenseForm.instructions_given}
              onChange={(e) => setDispenseForm({ ...dispenseForm, instructions_given: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDispenseItem(null)} className="px-4 py-2 text-sm text-slate-600">
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? copy.dispensingBtn : copy.confirmDispenseBtn}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Medicine Modal */}
      <Modal open={medModalOpen} onClose={() => setMedModalOpen(false)} title={copy.addMedModalTitle} maxWidth="max-w-md">
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleAddMedicine} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.medNameLabel}
            </label>
            <input
              type="text"
              required
              value={medForm.name}
              onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.strengthLabel}
              </label>
              <input
                type="text"
                required
                value={medForm.strength}
                onChange={(e) => setMedForm({ ...medForm, strength: e.target.value })}
                placeholder={copy.strengthPlaceholder}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.formLabel}
              </label>
              <input
                type="text"
                required
                value={medForm.form}
                onChange={(e) => setMedForm({ ...medForm, form: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.initialStockLabel}
              </label>
              <input
                type="number"
                min="0"
                value={medForm.stock_quantity}
                onChange={(e) => setMedForm({ ...medForm, stock_quantity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.reorderLevelLabel}
              </label>
              <input
                type="number"
                min="0"
                value={medForm.reorder_level}
                onChange={(e) => setMedForm({ ...medForm, reorder_level: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMedModalOpen(false)} className="px-4 py-2 text-sm text-slate-600">
              {copy.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? copy.addingMedBtn : copy.addMedSubmitBtn}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}