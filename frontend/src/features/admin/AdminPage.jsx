import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useStoreRevision } from '../../hooks/useHsimsData';
import { PageHeader } from '../../components/PageHeader';
import { Modal } from '../../components/Modal';
import { ROLE_META, ROLES } from '../../utils/constants';
import { formatDateTime } from '../../utils/patientNumber';
import { supabase } from '../../services/supabaseClient';

const ADMIN_COPY = {
  en: {
    title: 'Administration & Audit Logs',
    subtitle: 'Manage staff accounts, roles, active/inactive status, and system audit logs.',
    refresh: 'Refresh',
    createStaff: 'Create Staff Account',
    staffAndRoles: 'Staff & Roles',
    auditTrail: 'Audit Trail',
    staffName: 'Staff Name',
    emailAndDept: 'Email & Dept',
    assignedRoles: 'Assigned Roles',
    status: 'Status',
    actions: 'Actions',
    active: 'Active',
    deactivated: 'Deactivated',
    rolesBtn: 'Roles',
    deactivateBtn: 'Deactivate',
    activateBtn: 'Activate',
    loadingStaff: 'Loading staff from Supabase...',
    noStaff: 'No provisioned staff found.',
    auditNote:
      'Audit entries capture actor, action, target table/record, timestamp, and non-sensitive metadata only.',
    loadingAudit: 'Loading audit logs...',
    noAudit: 'No audit logs recorded yet.',
    onLabel: 'on',
    actorLabel: 'Actor',
    systemActor: 'System',
    metadataLabel: 'Metadata',
    provisionTitle: 'Provision Staff Account',
    supabaseUidLabel: 'Supabase Auth User ID (UUID) *',
    supabaseUidHint:
      'First create the user in Supabase Dashboard -> Authentication -> Users, then paste their User ID here.',
    fullNameLabel: 'Full Name *',
    emailLabel: 'Email *',
    departmentLabel: 'Department',
    approvedRolesLabel: 'Approved Roles *',
    cancel: 'Cancel',
    saving: 'Saving...',
    saveStaffAccount: 'Save Staff Account',
    assignRolesTitle: 'Assign Staff Roles',
    saveRoleAssignments: 'Save Role Assignments',
    selectOneRoleErr: 'Select at least one role.',
    staffNeedsRoleErr: 'Staff member must have at least one role.',
    uidRequiredErr:
      'Supabase Auth User UUID is required (create the user in Supabase Authentication -> Users first).',
    loadAdminErr: 'Failed to load admin data from Supabase.',
    createdStaffMsg: (name) => `Created staff account for ${name}.`,
    provisionedStaffMsg: (name) => `Provisioned staff account for ${name}.`,
    updatedRolesMsg: (name) => `Updated roles for ${name}.`,
    statusChangedMsg: (active, name) => `${active ? 'Activated' : 'Deactivated'} ${name}.`,
  },
  am: {
    title: 'አስተዳደር እና የኦዲት መዝገቦች',
    subtitle: 'የሰራተኛ መለያዎችን፣ ሚናዎችን፣ ማንቃት/ማግደን እና የደህንነት ኦዲት መዝገቦችን ያስተዳድራል።',
    refresh: 'አድስ',
    createStaff: 'የሰራተኛ መለያ ፍጠር',
    staffAndRoles: 'ሰራተኞች እና ሚናዎች',
    auditTrail: 'የኦዲት መዝገብ',
    staffName: 'የሰራተኛ ስም',
    emailAndDept: 'ኢሜይል እና ክፍል',
    assignedRoles: 'የተሰጡ ሚናዎች',
    status: 'ሁኔታ',
    actions: 'ድርጊቶች',
    active: 'ንቁ',
    deactivated: 'የታገደ',
    rolesBtn: 'ሚናዎች',
    deactivateBtn: 'አግድ',
    activateBtn: 'አንቃ',
    loadingStaff: 'የሰራተኛ መረጃ ከSupabase በመጫን ላይ...',
    noStaff: 'የተመዘገበ ሰራተኛ አልተገኘም።',
    auditNote:
      'የኦዲት መዝገቦች ድርጊቱን የፈጸመውን ሰው፣ የተከናወነውን ተግባር፣ የሠንጠረዥ/መዝገብ መለያ፣ ሰዓት እና ሚስጥራዊ ያልሆነ ሜታዳታ ብቻ ይይዛሉ።',
    loadingAudit: 'የኦዲት መዝገቦች በመጫን ላይ...',
    noAudit: 'እስካሁን የተመዘገበ የኦዲት መዝገብ የለም።',
    onLabel: 'በ',
    actorLabel: 'ፈጻሚ',
    systemActor: 'ስርዓት',
    metadataLabel: 'ሜታዳታ',
    provisionTitle: 'የሰራተኛ መለያ ፍጠር / አስመዝግብ',
    supabaseUidLabel: 'Supabase Auth User ID (UUID) *',
    supabaseUidHint:
      'መጀመሪያ ተጠቃሚውን በSupabase Dashboard -> Authentication -> Users ውስጥ ይፍጠሩ፣ ከዚያ User ID እዚህ ያስገቡ።',
    fullNameLabel: 'ሙሉ ስም *',
    emailLabel: 'ኢሜይል *',
    departmentLabel: 'የስራ ክፍል',
    approvedRolesLabel: 'የተፈቀዱ ሚናዎች *',
    cancel: 'ሰርዝ',
    saving: 'በማስቀመጥ ላይ...',
    saveStaffAccount: 'የሰራተኛ መለያ አስቀምጥ',
    assignRolesTitle: 'የሰራተኛ ሚናዎችን መድብ',
    saveRoleAssignments: 'የሚና ለውጥ አስቀምጥ',
    selectOneRoleErr: 'ቢያንስ አንድ ሚና ይምረጡ።',
    staffNeedsRoleErr: 'ሰራተኛው ቢያንስ አንድ ሚና ሊኖረው ይገባል።',
    uidRequiredErr:
      'Supabase Auth User UUID ያስፈልጋል (መጀመሪያ በSupabase Authentication -> Users ውስጥ ተጠቃሚ ይፍጠሩ)።',
    loadAdminErr: 'የአስተዳደር መረጃን ከSupabase መጫን አልተቻለም።',
    createdStaffMsg: (name) => `ለ${name} የሰራተኛ መለያ ተፈጥሯል።`,
    provisionedStaffMsg: (name) => `ለ${name} የሰራተኛ መለያ ተመዝግቧል።`,
    updatedRolesMsg: (name) => `የ${name} ሚናዎች ተሻሽለዋል።`,
    statusChangedMsg: (active, name) => `${name} ${active ? 'ነቅቷል' : 'ታግዷል'}።`,
  },
  om: {
    title: 'Bulchiinsa fi Galmee Odiitii',
    subtitle: 'Herrega hojjetaa, gaheewwan, haala sochii fi galmee odiitii sirnaa bulchaa.',
    refresh: 'Haaromsi',
    createStaff: 'Herrega Hojjetaa Uumi',
    staffAndRoles: 'Hojjettoota fi Gaheewwan',
    auditTrail: 'Galmee Odiitii',
    staffName: 'Maqaa Hojjetaa',
    emailAndDept: 'Imeelii fi Kutaa',
    assignedRoles: 'Gaheewwan Kennaman',
    status: 'Haala',
    actions: 'Gochawwan',
    active: 'Si’aawa',
    deactivated: 'Dhaabbate',
    rolesBtn: 'Gaheewwan',
    deactivateBtn: 'Dhorki',
    activateBtn: 'Si’eessi',
    loadingStaff: 'Odeeffannoo hojjetaa Supabase irraa fe’aa jira...',
    noStaff: 'Hojjetaan galmaa’e hin argamne.',
    auditNote:
      'Galmeen odiitii raawwataa, gocha, gabatee/galmee, yeroo fi meetaadeetaa iccitii hin taane qofa qabata.',
    loadingAudit: 'Galmee odiitii fe’aa jira...',
    noAudit: 'Galmeen odiitii ammaatti hin galmoofne.',
    onLabel: 'irratti',
    actorLabel: 'Raawwataa',
    systemActor: 'Sirna',
    metadataLabel: 'Meetaadeetaa',
    provisionTitle: 'Herrega Hojjetaa Uumi / Galmeessi',
    supabaseUidLabel: 'Supabase Auth User ID (UUID) *',
    supabaseUidHint:
      'Jalqaba Supabase Dashboard -> Authentication -> Users keessatti fayyadamaa uumaa, sana booda User ID asitti maxxansaa.',
    fullNameLabel: 'Maqaa Guutuu *',
    emailLabel: 'Imeelii *',
    departmentLabel: 'Kutaa Hojii',
    approvedRolesLabel: 'Gaheewwan Heeyyamaman *',
    cancel: 'Haqi',
    saving: 'Ol kaa’aa jira...',
    saveStaffAccount: 'Herrega Hojjetaa Ol Kaa’i',
    assignRolesTitle: 'Gahee Hojjetaa Kenni',
    saveRoleAssignments: 'Ramaddii Gahee Ol Kaa’i',
    selectOneRoleErr: 'Gahee tokko yoo xiqqaate filadhaa.',
    staffNeedsRoleErr: 'Hojjetaan gahee tokko yoo xiqqaate qabaachuu qaba.',
    uidRequiredErr:
      'Supabase Auth User UUID barbaachisaadha (jalqaba Supabase Authentication -> Users keessatti fayyadamaa uumaa).',
    loadAdminErr: 'Odeeffannoo bulchiinsaa Supabase irraa fe’uun hin danda’amne.',
    createdStaffMsg: (name) => `Herregni hojjetaa ${name}f uumameera.`,
    provisionedStaffMsg: (name) => `Herregni hojjetaa ${name}f galmaa’eera.`,
    updatedRolesMsg: (name) => `Gaheen ${name} fooyya’eera.`,
    statusChangedMsg: (active, name) => `${name} ${active ? 'si’aa’eera' : 'dhorkameera'}.`,
  },
};

export function AdminPage() {
  useStoreRevision();
  const { user, can, store, isSupabaseMode } = useAuth();
  const { language = 'am' } = useLanguage();

  const copy = ADMIN_COPY[language] || ADMIN_COPY.am;

  const [staffList, setStaffList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [allRoles, setAllRoles] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [tab, setTab] = useState(can('MANAGE_USERS') ? 'STAFF' : 'AUDIT');
  const [createOpen, setCreateOpen] = useState(false);
  const [roleModalStaff, setRoleModalStaff] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [staffForm, setStaffForm] = useState({
    user_id: '',
    full_name: '',
    email: '',
    department: '',
    roles: [ROLES.RECEPTIONIST],
  });
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSupabaseAdminData = useCallback(async () => {
    if (!isSupabaseMode || !supabase) {
      setStaffList(can('MANAGE_USERS') ? store.listStaffAccounts(user) : []);
      setAuditLogs(can('VIEW_AUDIT_LOGS') ? store.listAuditLogs(user) : []);
      return;
    }

    setLoadingData(true);
    setError('');
    try {
      const { data: rolesData } = await supabase
        .from('roles')
        .select('role_id, role_code, role_name');
      if (rolesData) {
        setAllRoles(rolesData);
      }

      if (can('MANAGE_USERS')) {
        const { data: profilesData, error: profErr } = await supabase
          .from('profiles')
          .select(
            'user_id, full_name, email, department, is_active, created_at, user_roles!user_roles_user_id_fkey(roles(role_code))'
          )
          .order('created_at', { ascending: true });

        if (profErr) {
          throw profErr;
        }

        const mappedStaff = (profilesData || []).map((p) => ({
          ...p,
          roles: (p.user_roles || []).map((ur) => ur.roles?.role_code).filter(Boolean),
        }));
        setStaffList(mappedStaff);
      }

      if (can('VIEW_AUDIT_LOGS')) {
        const { data: logsData, error: logErr } = await supabase
          .from('audit_logs')
          .select(
            'audit_id, actor_id, action, table_name, record_id, timestamp, safe_metadata, actor:profiles!audit_logs_actor_id_fkey(full_name)'
          )
          .order('timestamp', { ascending: false })
          .limit(100);

        if (logErr) {
          throw logErr;
        }
        setAuditLogs(logsData || []);
      }
    } catch (err) {
      setError(err.message || copy.loadAdminErr);
    } finally {
      setLoadingData(false);
    }
  }, [isSupabaseMode, can, store, user, copy.loadAdminErr]);

  useEffect(() => {
    loadSupabaseAdminData();
  }, [loadSupabaseAdminData]);

  const logSupabaseAudit = async (action, tableName, recordId, safeMetadata = {}) => {
    if (!isSupabaseMode || !supabase) {
      return;
    }
    await supabase.from('audit_logs').insert({
      actor_id: user.user_id,
      action,
      table_name: tableName,
      record_id: recordId,
      safe_metadata: safeMetadata,
    });
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setError('');
    if (staffForm.roles.length === 0) {
      setError(copy.selectOneRoleErr);
      return;
    }

    if (!isSupabaseMode || !supabase) {
      try {
        store.createStaffAccount(user, staffForm);
        setFeedback(copy.createdStaffMsg(staffForm.full_name));
        setCreateOpen(false);
        setStaffForm({
          user_id: '',
          full_name: '',
          email: '',
          department: '',
          roles: [ROLES.RECEPTIONIST],
        });
        loadSupabaseAdminData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    setSubmitting(true);
    try {
      const cleanUserId = staffForm.user_id.trim();
      if (!cleanUserId) {
        throw new Error(copy.uidRequiredErr);
      }

      const { error: profErr } = await supabase.from('profiles').upsert({
        user_id: cleanUserId,
        full_name: staffForm.full_name.trim(),
        email: staffForm.email.trim().toLowerCase(),
        department: staffForm.department.trim() || null,
        is_active: true,
      });
      if (profErr) {
        throw profErr;
      }

      const roleRows = staffForm.roles
        .map((code) => allRoles.find((r) => r.role_code === code))
        .filter(Boolean)
        .map((r) => ({
          user_id: cleanUserId,
          role_id: r.role_id,
          assigned_by: user.user_id,
        }));

      if (roleRows.length > 0) {
        const { error: urErr } = await supabase.from('user_roles').upsert(roleRows, {
          onConflict: 'user_id,role_id',
        });
        if (urErr) {
          throw urErr;
        }
      }

      await logSupabaseAudit('PROVISION_STAFF', 'profiles', cleanUserId, {
        email: staffForm.email.trim(),
        roles: staffForm.roles,
      });

      setFeedback(copy.provisionedStaffMsg(staffForm.full_name));
      setCreateOpen(false);
      setStaffForm({
        user_id: '',
        full_name: '',
        email: '',
        department: '',
        roles: [ROLES.RECEPTIONIST],
      });
      await loadSupabaseAdminData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRoles = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedRoles.length === 0) {
      setError(copy.staffNeedsRoleErr);
      return;
    }

    if (!isSupabaseMode || !supabase) {
      try {
        store.updateStaffRoles(user, roleModalStaff.user_id, selectedRoles);
        setFeedback(copy.updatedRolesMsg(roleModalStaff.full_name));
        setRoleModalStaff(null);
        loadSupabaseAdminData();
      } catch (err) {
        setError(err.message);
      }
      return;
    }

    setSubmitting(true);
    try {
      const { error: delErr } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', roleModalStaff.user_id);
      if (delErr) {
        throw delErr;
      }

      const newRoleRows = selectedRoles
        .map((code) => allRoles.find((r) => r.role_code === code))
        .filter(Boolean)
        .map((r) => ({
          user_id: roleModalStaff.user_id,
          role_id: r.role_id,
          assigned_by: user.user_id,
        }));

      if (newRoleRows.length > 0) {
        const { error: insErr } = await supabase.from('user_roles').insert(newRoleRows);
        if (insErr) {
          throw insErr;
        }
      }

      await logSupabaseAudit('UPDATE_STAFF_ROLES', 'user_roles', roleModalStaff.user_id, {
        roles: selectedRoles,
      });

      setFeedback(copy.updatedRolesMsg(roleModalStaff.full_name));
      setRoleModalStaff(null);
      await loadSupabaseAdminData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (staffMember) => {
    setError('');
    const nextStatus = !staffMember.is_active;

    if (!isSupabaseMode || !supabase) {
      store.setStaffActiveStatus(user, staffMember.user_id, nextStatus);
      setFeedback(copy.statusChangedMsg(nextStatus, staffMember.full_name));
      loadSupabaseAdminData();
      return;
    }

    try {
      const { error: updErr } = await supabase
        .from('profiles')
        .update({ is_active: nextStatus, updated_at: new Date().toISOString() })
        .eq('user_id', staffMember.user_id);
      if (updErr) {
        throw updErr;
      }

      await logSupabaseAudit(
        nextStatus ? 'ACTIVATE_STAFF' : 'DEACTIVATE_STAFF',
        'profiles',
        staffMember.user_id,
        { is_active: nextStatus }
      );

      setFeedback(copy.statusChangedMsg(nextStatus, staffMember.full_name));
      await loadSupabaseAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleRoleInList = (list, roleCode) =>
    list.includes(roleCode) ? list.filter((r) => r !== roleCode) : [...list, roleCode];

  return (
    <div>
      <PageHeader
        title={copy.title}
        description={copy.subtitle}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSupabaseAdminData}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              {copy.refresh}
            </button>
            {can('MANAGE_USERS') && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <UserPlus className="h-4 w-4" />
                {copy.createStaff}
              </button>
            )}
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {feedback}
        </div>
      )}

      {error && !createOpen && !roleModalStaff && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="mb-5 flex gap-2">
        {can('MANAGE_USERS') && (
          <button
            type="button"
            onClick={() => setTab('STAFF')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border ${
              tab === 'STAFF'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
            }`}
          >
            {copy.staffAndRoles} ({staffList.length})
          </button>
        )}
        {can('VIEW_AUDIT_LOGS') && (
          <button
            type="button"
            onClick={() => setTab('AUDIT')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border ${
              tab === 'AUDIT'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
            }`}
          >
            {copy.auditTrail} ({auditLogs.length})
          </button>
        )}
      </div>

      {tab === 'STAFF' && can('MANAGE_USERS') && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">{copy.staffName}</th>
                <th className="px-5 py-3">{copy.emailAndDept}</th>
                <th className="px-5 py-3">{copy.assignedRoles}</th>
                <th className="px-5 py-3">{copy.status}</th>
                <th className="px-5 py-3 text-right">{copy.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {staffList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                    {loadingData ? copy.loadingStaff : copy.noStaff}
                  </td>
                </tr>
              ) : (
                staffList.map((s) => (
                  <tr key={s.user_id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{s.full_name}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <div>{s.email}</div>
                      <div className="text-slate-400">{s.department || '-'}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {s.roles.map((r) => (
                          <span
                            key={r}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              ROLE_META[r]?.badgeClass || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {ROLE_META[r]?.label || r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          s.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {s.is_active ? copy.active : copy.deactivated}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setRoleModalStaff(s);
                          setSelectedRoles([...s.roles]);
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {copy.rolesBtn}
                      </button>
                      {s.user_id !== user.user_id && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(s)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            s.is_active
                              ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {s.is_active ? copy.deactivateBtn : copy.activateBtn}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'AUDIT' && can('VIEW_AUDIT_LOGS') && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600 flex items-center gap-2 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            {copy.auditNote}
          </div>
          <div className="divide-y divide-slate-100 max-h-[550px] overflow-y-auto dark:divide-slate-800">
            {auditLogs.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                {loadingData ? copy.loadingAudit : copy.noAudit}
              </div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.audit_id}
                  className="px-5 py-3 text-xs flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">{log.action}</span>
                    <span className="ml-2 text-slate-600 dark:text-slate-300">
                      {copy.onLabel} <strong>{log.table_name}</strong> ({log.record_id || '-'})
                    </span>
                    <div className="text-slate-500 mt-0.5">
                      {copy.actorLabel}: {log.actor?.full_name || log.actor_id || copy.systemActor} • {copy.metadataLabel}:{' '}
                      <code className="text-[11px] bg-slate-100 px-1 rounded dark:bg-slate-800 dark:text-slate-200">
                        {JSON.stringify(log.safe_metadata)}
                      </code>
                    </div>
                  </div>
                  <span className="text-slate-400 shrink-0">{formatDateTime(log.timestamp)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={copy.provisionTitle}>
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleCreateStaff} className="space-y-4">
          {isSupabaseMode && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.supabaseUidLabel}
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 8e015938-d353-4f4b-85e2-788ec29ad2ef"
                value={staffForm.user_id}
                onChange={(e) => setStaffForm({ ...staffForm, user_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {copy.supabaseUidHint}
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.fullNameLabel}
              </label>
              <input
                type="text"
                required
                value={staffForm.full_name}
                onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                {copy.emailLabel}
              </label>
              <input
                type="email"
                required
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
              {copy.departmentLabel}
            </label>
            <input
              type="text"
              value={staffForm.department}
              onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-2">
              {copy.approvedRolesLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(ROLE_META).map((rm) => (
                <label
                  key={rm.code}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={staffForm.roles.includes(rm.code)}
                    onChange={() =>
                      setStaffForm({
                        ...staffForm,
                        roles: toggleRoleInList(staffForm.roles, rm.code),
                      })
                    }
                  />
                  <span>{rm.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm text-slate-600"
            >
              {copy.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-emerald-700"
            >
              {submitting ? copy.saving : copy.saveStaffAccount}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(roleModalStaff)}
        onClose={() => setRoleModalStaff(null)}
        title={copy.assignRolesTitle}
        subtitle={roleModalStaff?.full_name}
      >
        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSaveRoles} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {Object.values(ROLE_META).map((rm) => (
              <label
                key={rm.code}
                className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-700"
              >
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(rm.code)}
                  onChange={() => setSelectedRoles(toggleRoleInList(selectedRoles, rm.code))}
                />
                <span>{rm.label}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRoleModalStaff(null)}
              className="px-4 py-2 text-sm text-slate-600"
            >
              {copy.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-emerald-700"
            >
              {submitting ? copy.saving : copy.saveRoleAssignments}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}