import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Video, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './Auth.module.css';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '', email: '', password: '', role: 'editor', organization: 'default',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.username || form.username.length < 3) e.username = 'Min 3 characters';
    if (!form.email) e.email = 'Email required';
    if (!form.password || form.password.length < 8) e.password = 'Min 8 characters';
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password))
      e.password = 'Needs uppercase, lowercase & number';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to VideoVault.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className={styles.page}>
      <div className={styles.bg} />
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}><Video size={24} /></div>
          <h1 className={styles.brandName}>VideoVault</h1>
        </div>

        <h2 className={styles.title}>Create account</h2>
        <p className={styles.subtitle}>Get started with secure video management.</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.row}>
            <div className="form-group">
              <label className="label">Username</label>
              <input className={`input ${errors.username ? 'input-error' : ''}`}
                placeholder="johndoe" value={form.username} onChange={set('username')} autoComplete="username" />
              {errors.username && <p className="form-error">{errors.username}</p>}
            </div>
            <div className="form-group">
              <label className="label">Role</label>
              <select className="input" value={form.role} onChange={set('role')}>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="label">Email</label>
            <input type="email" className={`input ${errors.email ? 'input-error' : ''}`}
              placeholder="you@example.com" value={form.email} onChange={set('email')} autoComplete="email" />
            {errors.email && <p className="form-error">{errors.email}</p>}
          </div>

          <div className="form-group">
            <label className="label">Organization</label>
            <input className="input" placeholder="my-org (optional)"
              value={form.organization} onChange={set('organization')} />
          </div>

          <div className="form-group">
            <label className="label">Password</label>
            <div className={styles.pwWrap}>
              <input type={showPw ? 'text' : 'password'}
                className={`input ${errors.password ? 'input-error' : ''}`}
                placeholder="Min 8 chars, upper + lower + number"
                value={form.password} onChange={set('password')} autoComplete="new-password" />
              <button type="button" className={styles.pwToggle} onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <p className="form-error">{errors.password}</p>}
          </div>

          <button type="submit" className={`btn btn-primary btn-lg ${styles.submitBtn}`} disabled={loading}>
            {loading ? <span className="animate-spin">⟳</span> : <UserPlus size={18} />}
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className={styles.switchLink}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
