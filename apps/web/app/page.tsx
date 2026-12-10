'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, CalendarDays, CalendarCheck, Clock3, Users, Wallet,
  LayoutDashboard, LogOut, Menu, X, Search, Plus, Check,
  XCircle, RefreshCw, ShieldCheck, UserRound, BriefcaseBusiness,
  AlertCircle, ArrowUpRight, FileText
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type Role = 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE' | 'PAYROLL';

type User = {
  id: string;
  email: string;
  role: Role;
};

type Employee = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle?: string;
  location?: string;
  department?: string;
};

type Leave = {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number | string;
  reason?: string;
  status: string;
  employee?: {
    firstName: string;
    lastName: string;
    employeeCode?: string;
  };
};

type Attendance = {
  id: string;
  checkIn?: string;
  checkOut?: string | null;
  status?: string;
  employee?: {
    firstName: string;
    lastName: string;
    employeeCode?: string;
  };
};

async function apiRequest(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result?.error?.message || result?.message || `Request failed (${response.status})`);
  }

  return result?.data ?? result;
}

const roleLabels: Record<Role, string> = {
  ADMIN: 'Administrator',
  HR: 'Human Resources',
  MANAGER: 'Manager',
  EMPLOYEE: 'Employee',
  PAYROLL: 'Payroll'
};

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, roles: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE', 'PAYROLL'] },
  { label: 'People', icon: Users, roles: ['ADMIN', 'HR', 'MANAGER', 'PAYROLL'] },
  { label: 'Attendance', icon: Clock3, roles: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] },
  { label: 'Time off', icon: CalendarDays, roles: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] },
  { label: 'Compensation', icon: Wallet, roles: ['ADMIN', 'HR', 'PAYROLL'] },
  { label: 'Documents', icon: FileText, roles: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] }
] as const;

function formatDate(value?: string) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

function formatTime(value?: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit'
  });
}

function initials(first?: string, last?: string) {
  return `${first?.[0] || ''}${last?.[0] || ''}`.toUpperCase() || 'PC';
}

export default function Home() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('Overview');
  const [search, setSearch] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [leaveType, setLeaveType] = useState('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [submittingLeave, setSubmittingLeave] = useState(false);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3000);
  }, []);

  const loadData = useCallback(async (authToken: string) => {
    setLoading(true);
    setError('');

    try {
      const [employeeRows, leaveRows, attendanceRows] = await Promise.all([
        apiRequest('/employees', authToken),
        apiRequest('/leave', authToken),
        apiRequest('/attendance/today', authToken)
      ]);

      setEmployees(Array.isArray(employeeRows) ? employeeRows : []);
      setLeaves(Array.isArray(leaveRows) ? leaveRows : []);
      setAttendance(Array.isArray(attendanceRows) ? attendanceRows : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('peoplecore_token');
    if (!saved) return;

    setToken(saved);
    apiRequest('/auth/me', saved)
      .then((currentUser: User) => setUser(currentUser))
      .catch(() => {
        sessionStorage.removeItem('peoplecore_token');
        setToken('');
        setUser(null);
      });
  }, []);

  useEffect(() => {
    if (token && user) loadData(token);
  }, [token, user, loadData]);

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.error?.message || 'Login failed.');
      }

      const newToken = result.data.token as string;
      const currentUser = result.data.user as User;

      sessionStorage.setItem('peoplecore_token', newToken);
      setToken(newToken);
      setUser(currentUser);
      setActive('Overview');
      notify('Welcome to PeopleCore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoginLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('peoplecore_token');
    setToken('');
    setUser(null);
    setEmployees([]);
    setLeaves([]);
    setAttendance([]);
    setEmail('');
    setPassword('');
    setActive('Overview');
  };

  const currentEmployee = employees[0];

  const pendingLeaves = useMemo(
    () => leaves.filter(item => item.status === 'PENDING'),
    [leaves]
  );

  const filteredEmployees = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return employees;
    return employees.filter(person =>
      `${person.firstName} ${person.lastName} ${person.email} ${person.department || ''} ${person.employeeCode}`
        .toLowerCase().includes(q)
    );
  }, [employees, search]);

  const ownAttendance = attendance.find(row => row.employee?.employeeCode === currentEmployee?.employeeCode);
  const hasOpenAttendance = attendance.some(row => !row.checkOut);

  const checkIn = async () => {
    if (!token || !currentEmployee) {
      notify('No employee profile is linked to this account.');
      return;
    }

    try {
      await apiRequest('/attendance/check-in', token, {
        method: 'POST',
        body: JSON.stringify({ employeeId: currentEmployee.id })
      });
      notify('Attendance check-in recorded.');
      await loadData(token);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Check-in failed.');
    }
  };

  const checkOut = async () => {
    if (!token) return;

    const openRecord = attendance.find(row => !row.checkOut);
    if (!openRecord) {
      notify('No open attendance record found.');
      return;
    }

    try {
      await apiRequest('/attendance/check-out', token, {
        method: 'POST',
        body: JSON.stringify({ attendanceId: openRecord.id })
      });
      notify('Attendance check-out recorded.');
      await loadData(token);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Check-out failed.');
    }
  };

  const applyLeave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token || !currentEmployee || !startDate || !endDate || !leaveReason.trim()) {
      notify('Please complete all leave details.');
      return;
    }

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    const days = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;

    if (days < 1) {
      notify('End date must be on or after the start date.');
      return;
    }

    setSubmittingLeave(true);

    try {
      await apiRequest('/leave', token, {
        method: 'POST',
        body: JSON.stringify({
          employeeId: currentEmployee.id,
          leaveType,
          startDate,
          endDate,
          days,
          reason: leaveReason.trim()
        })
      });

      setStartDate('');
      setEndDate('');
      setLeaveReason('');
      notify('Leave request submitted.');
      await loadData(token);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit leave request.');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const decideLeave = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    if (!token) return;

    try {
      await apiRequest(`/leave/${id}/decision`, token, {
        method: 'PATCH',
        body: JSON.stringify({ decision })
      });
      notify(`Leave request ${decision.toLowerCase()}.`);
      await loadData(token);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update leave request.');
    }
  };

  if (!user || !token) {
    return (
      <main className="pc-login-shell">
        <section className="pc-login-card">
          <div className="pc-brand">
            <div className="pc-brand-mark">p.</div>
            <div><strong>peoplecore</strong><span>PEOPLE OPERATIONS</span></div>
          </div>
          <div className="pc-login-intro">
            <span className="pc-eyebrow">A MORE HUMAN WORKPLACE</span>
            <h1>People first.<br /><em>Always.</em></h1>
            <p>Sign in to your PeopleCore workspace and make room for the work that matters.</p>
          </div>
          <form onSubmit={login} className="pc-login-form">
            <label htmlFor="email">Work email</label>
            <input id="email" type="email" autoComplete="username" required value={email}
              onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" required value={password}
              onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />
            {error && <div className="pc-error"><AlertCircle size={16} />{error}</div>}
            <button className="pc-primary pc-login-submit" disabled={loginLoading}>
              {loginLoading ? 'Signing in…' : 'Sign in to PeopleCore'} <ArrowUpRight size={17} />
            </button>
          </form>
          <div className="pc-demo-note">
            <ShieldCheck size={17} />
            <span>Demo accounts are configured in the project seed data. Use your assigned role credentials.</span>
          </div>
          <footer className="pc-login-footer">© 2026 PeopleCore · Made for people, not paperwork.</footer>
        </section>
        <aside className="pc-login-art">
          <div className="pc-art-orbit orbit-one" />
          <div className="pc-art-orbit orbit-two" />
          <div className="pc-art-content">
            <span className="pc-art-kicker">THE PEOPLE PLATFORM</span>
            <h2>Great work<br />happens when<br /><i>people thrive.</i></h2>
            <p>One thoughtful space for the moments that make a workplace feel human.</p>
            <div className="pc-art-stats">
              <div><strong>01</strong><span>People</span></div>
              <div><strong>02</strong><span>Culture</span></div>
              <div><strong>03</strong><span>Growth</span></div>
            </div>
          </div>
          <span className="pc-art-foot">PEOPLECORE · WORKSPACE EXPERIENCE</span>
        </aside>
      </main>
    );
  }

  const allowedNav = navItems.filter(item => (item.roles as readonly string[]).includes(user.role));

  return (
    <main className="pc-shell">
      <aside className={`pc-sidebar ${menuOpen ? 'pc-mobile-open' : ''}`}>
        <div className="pc-brand">
          <div className="pc-brand-mark">p.</div>
          <div><strong>peoplecore</strong><span>PEOPLE OPERATIONS</span></div>
          <button className="pc-mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button>
        </div>

        <div className="pc-workspace">
          <div className="pc-workspace-icon">P</div>
          <div><b>PeopleCore</b><small>Workspace · India</small></div>
        </div>

        <div className="pc-nav-label">WORKSPACE</div>
        <nav className="pc-nav">
          {allowedNav.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.label} onClick={() => { setActive(item.label); setMenuOpen(false); }}
                className={active === item.label ? 'active' : ''}>
                <Icon size={18} /><span>{item.label}</span>
                {item.label === 'Time off' && pendingLeaves.length > 0 && user.role !== 'EMPLOYEE'
                  ? <em>{pendingLeaves.length}</em> : null}
              </button>
            );
          })}
        </nav>

        <div className="pc-sidebar-bottom">
          <div className="pc-sidebar-note">
            <ShieldCheck size={18} />
            <b>People, thoughtfully managed.</b>
            <p>Your workspace for everyday people operations.</p>
          </div>
          <button className="pc-logout" onClick={logout}><LogOut size={17} /> Sign out</button>
          <div className="pc-profile">
            <div className="pc-avatar">{user.email.slice(0, 2).toUpperCase()}</div>
            <div><b>{user.email.split('@')[0]}</b><small>{roleLabels[user.role] || user.role}</small></div>
            <ShieldCheck size={17} />
          </div>
        </div>
      </aside>

      {menuOpen && <button className="pc-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <section className="pc-main">
        <header className="pc-topbar">
          <button className="pc-mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu /></button>
          <div className="pc-breadcrumb">Workspace <span>/</span> <b>{active}</b></div>
          <div className="pc-top-right">
            <div className="pc-role-chip"><span />{roleLabels[user.role] || user.role}</div>
            <button className="pc-icon-btn" onClick={() => loadData(token)} title="Refresh data"><RefreshCw size={17} /></button>
            <div className="pc-top-avatar">{user.email.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>

        <div className="pc-content">
          <div className="pc-page-heading">
            <div>
              <div className="pc-eyebrow"><span className="pc-live-dot" /> PEOPLECORE WORKSPACE</div>
              <h1>{active === 'Overview' ? 'A good day starts with your people.' : active}</h1>
              <p>{active === 'Overview'
                ? `Welcome back. Here’s what’s happening in your workspace.`
                : `Your ${active.toLowerCase()} workspace, connected to live records.`}</p>
            </div>
            <div className="pc-heading-actions">
              <button className="pc-outline" onClick={() => loadData(token)}><RefreshCw size={15} /> Refresh</button>
            </div>
          </div>

          {error && <div className="pc-error pc-page-error"><AlertCircle size={17} />{error}</div>}

          {loading && <div className="pc-loading"><RefreshCw size={17} className="pc-spin" /> Syncing live workspace data…</div>}

          {active === 'Overview' && (
            <>
              <div className="pc-stats-grid">
                <article className="pc-stat-card">
                  <div className="pc-stat-top"><span>{user.role === 'EMPLOYEE' ? 'My profile' : 'Active people'}</span><span className="pc-stat-icon sage"><Users size={18} /></span></div>
                  <strong>{employees.length}</strong>
                  <small>{user.role === 'EMPLOYEE' ? 'Employee profile linked' : 'Employee records returned by API'}</small>
                </article>
                <article className="pc-stat-card">
                  <div className="pc-stat-top"><span>Here today</span><span className="pc-stat-icon peach"><CalendarCheck size={18} /></span></div>
                  <strong>{attendance.length}</strong>
                  <small>Attendance records for today</small>
                </article>
                <article className="pc-stat-card">
                  <div className="pc-stat-top"><span>Pending leave</span><span className="pc-stat-icon lilac"><CalendarDays size={18} /></span></div>
                  <strong>{user.role === 'EMPLOYEE' ? leaves.filter(x => x.status === 'PENDING').length : pendingLeaves.length}</strong>
                  <small>{user.role === 'EMPLOYEE' ? 'Your requests awaiting review' : 'Requests awaiting decision'}</small>
                </article>
                <article className="pc-stat-card">
                  <div className="pc-stat-top"><span>Workspace access</span><span className="pc-stat-icon gold"><ShieldCheck size={18} /></span></div>
                  <strong className="pc-stat-role">{user.role}</strong>
                  <small>Signed in and authenticated</small>
                </article>
              </div>

              <div className="pc-dashboard-grid">
                <section className="pc-panel">
                  <div className="pc-panel-heading">
                    <div><span className="pc-eyebrow">YOUR WORKSPACE</span><h2>{user.role === 'EMPLOYEE' ? 'My profile' : 'People directory'}</h2></div>
                    <button className="pc-text-btn" onClick={() => setActive('People')}>View all <ArrowUpRight size={15} /></button>
                  </div>
                  {employees.length === 0 ? <div className="pc-empty">No employee profile is linked to this account.</div> :
                    <div className="pc-people-list">
                      {employees.slice(0, 5).map(person => (
                        <div className="pc-person-row" key={person.id}>
                          <div className="pc-person-avatar">{initials(person.firstName, person.lastName)}</div>
                          <div className="pc-person-info"><b>{person.firstName} {person.lastName}</b><span>{person.jobTitle || 'Team member'} · {person.department || 'No department'}</span></div>
                          <span className="pc-status"><i /> Active</span>
                        </div>
                      ))}
                    </div>
                  }
                </section>

                <section className="pc-panel">
                  <div className="pc-panel-heading"><div><span className="pc-eyebrow">TODAY</span><h2>Attendance snapshot</h2></div><Clock3 size={19} /></div>
                  {user.role === 'EMPLOYEE' && (
                    <div className="pc-attendance-actions">
                      <button className="pc-primary" onClick={checkIn}><Check size={16} /> Check in</button>
                      <button className="pc-outline" onClick={checkOut}><LogOut size={16} /> Check out</button>
                    </div>
                  )}
                  <div className="pc-attendance-list">
                    {attendance.length === 0 ? <div className="pc-empty">No attendance records for today yet.</div> :
                      attendance.slice(0, 5).map(row => (
                        <div className="pc-attendance-row" key={row.id}>
                          <div><b>{row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : 'Attendance record'}</b><small>{row.employee?.employeeCode || ''}</small></div>
                          <div className="pc-time-pair"><span>In <b>{formatTime(row.checkIn)}</b></span><span>Out <b>{formatTime(row.checkOut)}</b></span></div>
                        </div>
                      ))}
                  </div>
                </section>
              </div>

              <section className="pc-panel pc-leave-overview">
                <div className="pc-panel-heading"><div><span className="pc-eyebrow">TIME AWAY</span><h2>Recent leave requests</h2></div><button className="pc-text-btn" onClick={() => setActive('Time off')}>Manage leave <ArrowUpRight size={15} /></button></div>
                <LeaveTable rows={leaves.slice(0, 5)} userRole={user.role} onDecision={decideLeave} />
              </section>
            </>
          )}

          {active === 'People' && (
            <section className="pc-panel">
              <div className="pc-panel-heading"><div><span className="pc-eyebrow">YOUR TEAM</span><h2>People directory</h2></div><span className="pc-count">{employees.length} records</span></div>
              <div className="pc-search"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, department or employee code…" /></div>
              <div className="pc-table-wrap">
                <table className="pc-table"><thead><tr><th>Employee</th><th>Employee ID</th><th>Department</th><th>Job title</th><th>Location</th></tr></thead>
                  <tbody>{filteredEmployees.map(person => <tr key={person.id}>
                    <td><div className="pc-table-person"><span className="pc-person-avatar">{initials(person.firstName, person.lastName)}</span><span><b>{person.firstName} {person.lastName}</b><small>{person.email}</small></span></div></td>
                    <td>{person.employeeCode}</td><td>{person.department || '—'}</td><td>{person.jobTitle || '—'}</td><td>{person.location || '—'}</td>
                  </tr>)}</tbody>
                </table>
                {filteredEmployees.length === 0 && <div className="pc-empty">No matching employee records found.</div>}
              </div>
            </section>
          )}

          {active === 'Attendance' && (
            <div className="pc-panel">
              <div className="pc-panel-heading"><div><span className="pc-eyebrow">TIME & ATTENDANCE</span><h2>Today’s attendance</h2></div><span className="pc-count">{attendance.length} records</span></div>
              {user.role === 'EMPLOYEE' && <div className="pc-attendance-actions"><button className="pc-primary" onClick={checkIn}><Check size={16} /> Check in</button><button className="pc-outline" onClick={checkOut}><LogOut size={16} /> Check out</button></div>}
              <div className="pc-table-wrap"><table className="pc-table"><thead><tr><th>Employee</th><th>Employee ID</th><th>Check in</th><th>Check out</th><th>Status</th></tr></thead>
                <tbody>{attendance.map(row => <tr key={row.id}><td><b>{row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : '—'}</b></td><td>{row.employee?.employeeCode || '—'}</td><td>{formatTime(row.checkIn)}</td><td>{formatTime(row.checkOut)}</td><td><span className={`pc-badge ${row.checkOut ? 'complete' : 'pending'}`}>{row.checkOut ? 'Completed' : 'In progress'}</span></td></tr>)}</tbody>
              </table>{attendance.length === 0 && <div className="pc-empty">No attendance entries found for today.</div>}</div>
              {user.role === 'EMPLOYEE' && <p className="pc-helper">Attendance actions apply to your linked employee profile.</p>}
            </div>
          )}

          {active === 'Time off' && (
            <div className="pc-dashboard-grid pc-leave-grid">
              {user.role === 'EMPLOYEE' && (
                <section className="pc-panel">
                  <div className="pc-panel-heading"><div><span className="pc-eyebrow">TAKE TIME TO RESET</span><h2>Request time off</h2></div><Plus size={19} /></div>
                  <form className="pc-leave-form" onSubmit={applyLeave}>
                    <label>Leave type</label>
                    <select value={leaveType} onChange={e => setLeaveType(e.target.value)}>
                      <option value="ANNUAL">Annual leave</option><option value="SICK">Sick leave</option><option value="PERSONAL">Personal leave</option>
                    </select>
                    <div className="pc-form-two"><div><label>Start date</label><input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} /></div><div><label>End date</label><input type="date" required min={startDate || undefined} value={endDate} onChange={e => setEndDate(e.target.value)} /></div></div>
                    <label>Reason</label><textarea required rows={3} value={leaveReason} onChange={e => setLeaveReason(e.target.value)} placeholder="Add a short note for your manager…" />
                    <button className="pc-primary" disabled={submittingLeave}>{submittingLeave ? 'Submitting…' : 'Submit request'} <ArrowUpRight size={16} /></button>
                  </form>
                </section>
              )}
              <section className="pc-panel">
                <div className="pc-panel-heading"><div><span className="pc-eyebrow">REQUESTS</span><h2>{user.role === 'EMPLOYEE' ? 'My leave requests' : 'Leave approvals'}</h2></div><span className="pc-count">{leaves.length} records</span></div>
                <LeaveTable rows={leaves} userRole={user.role} onDecision={decideLeave} />
              </section>
            </div>
          )}

          {active === 'Compensation' && (
            <section className="pc-panel pc-feature-placeholder">
              <div className="pc-feature-icon"><Wallet size={25} /></div>
              <span className="pc-eyebrow">PAYROLL WORKSPACE</span>
              <h2>Compensation operations</h2>
              <p>The API currently supports creating draft payroll runs when a valid payroll period is supplied. Payroll period listing, salary calculations, payslip generation and payment processing are not yet connected to this screen.</p>
              <div className="pc-feature-status"><AlertCircle size={17} /> Payroll calculations are not enabled in this build.</div>
            </section>
          )}

          {active === 'Documents' && (
            <section className="pc-panel pc-feature-placeholder">
              <div className="pc-feature-icon"><FileText size={25} /></div>
              <span className="pc-eyebrow">EMPLOYEE RECORDS</span>
              <h2>Documents workspace</h2>
              <p>Document storage and upload workflows are not yet connected to the API. This area is reserved for employee document management.</p>
              <div className="pc-feature-status"><AlertCircle size={17} /> Document upload is not enabled in this build.</div>
            </section>
          )}

          <footer className="pc-footer"><span>© 2026 PeopleCore</span><span>Made for people, not paperwork.</span><span>v1.0.0 · {roleLabels[user.role]}</span></footer>
        </div>
      </section>

      {toast && <div className="pc-toast"><Check size={16} />{toast}</div>}
    </main>
  );
}

function LeaveTable({
  rows, userRole, onDecision
}: {
  rows: Leave[];
  userRole: Role;
  onDecision: (id: string, decision: 'APPROVED' | 'REJECTED') => void;
}) {
  const canDecide = ['ADMIN', 'HR', 'MANAGER'].includes(userRole);

  if (rows.length === 0) return <div className="pc-empty">No leave requests found.</div>;

  return (
    <div className="pc-table-wrap">
      <table className="pc-table">
        <thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Days</th><th>Status</th>{canDecide && <th>Action</th>}</tr></thead>
        <tbody>{rows.map(row => (
          <tr key={row.id}>
            <td><b>{row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : 'My request'}</b></td>
            <td>{row.leaveType}</td>
            <td>{formatDate(row.startDate)} – {formatDate(row.endDate)}</td>
            <td>{Number(row.days)}</td>
            <td><span className={`pc-badge ${row.status === 'APPROVED' ? 'complete' : row.status === 'REJECTED' ? 'rejected' : 'pending'}`}>{row.status}</span></td>
            {canDecide && <td>{row.status === 'PENDING' ? <div className="pc-row-actions"><button title="Approve" onClick={() => onDecision(row.id, 'APPROVED')}><Check size={16} /></button><button title="Reject" onClick={() => onDecision(row.id, 'REJECTED')}><XCircle size={16} /></button></div> : '—'}</td>}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}