/* Authentication pages: login, register, forgot & reset password */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-brand]').forEach(el => { el.innerHTML = LMS.ui.brand(); });

  const roleRedirect = { student: 'student/dashboard.html', instructor: 'instructor/dashboard.html', admin: 'admin/dashboard.html' };
  const role = (form) => form.querySelector('input[name="role"]:checked')?.value || 'student';

  // Pre-select role from ?role=instructor
  const r = LMS.qs('role');
  if (r) { const el = document.querySelector(`input[name="role"][value="${r}"]`); if (el) el.checked = true; }

  document.querySelectorAll('[data-social]').forEach(btn => btn.addEventListener('click', () =>
    LMS.ui.toast(`${btn.dataset.social} sign-in will be connected when the backend is ready.`, 'info', 'Coming soon')));

  // Login
  const login = document.getElementById('loginForm');
  if (login) login.onValid = async (form) => {
    const btn = form.querySelector('[type="submit"]');
    LMS.ui.loading(btn, true, 'Signing in...');
    await LMS.api.login(form.email.value, form.password.value);
    LMS.ui.toast('Login successful. Redirecting to your dashboard…', 'success', 'Welcome back!');
    setTimeout(() => { location.href = roleRedirect[role(form)]; }, 900);
  };

  // Register
  const reg = document.getElementById('registerForm');
  if (reg) reg.onValid = async (form) => {
    const btn = form.querySelector('[type="submit"]');
    LMS.ui.loading(btn, true, 'Creating account...');
    await LMS.api.register({ role: role(form), email: form.regEmail.value });
    LMS.ui.toast('Your account has been created.', 'success', 'Account created');
    setTimeout(() => { location.href = roleRedirect[role(form)]; }, 900);
  };

  // Forgot password
  const forgot = document.getElementById('forgotForm');
  if (forgot) {
    forgot.onValid = async (form) => {
      const btn = form.querySelector('[type="submit"]');
      LMS.ui.loading(btn, true, 'Sending...');
      await new Promise(res => setTimeout(res, 900));
      document.getElementById('sentTo').textContent = form.fpEmail.value;
      document.getElementById('requestStep').classList.add('d-none');
      document.getElementById('sentStep').classList.remove('d-none');
    };
    document.getElementById('resend').addEventListener('click', (e) => { e.preventDefault(); LMS.ui.toast('A new code has been sent.', 'info', 'Code resent'); });
  }

  // Reset password: OTP inputs auto-advance & paste support
  const otp = document.getElementById('otp');
  if (otp) {
    const inputs = [...otp.querySelectorAll('input')];
    inputs.forEach((input, i) => {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 1);
        if (input.value && inputs[i + 1]) inputs[i + 1].focus();
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !input.value && inputs[i - 1]) inputs[i - 1].focus(); });
      input.addEventListener('paste', (e) => {
        const digits = (e.clipboardData.getData('text').match(/\d/g) || []).slice(0, 6);
        if (!digits.length) return;
        e.preventDefault();
        digits.forEach((d, j) => { if (inputs[j]) inputs[j].value = d; });
        inputs[Math.min(digits.length, 5)].focus();
      });
    });
    document.getElementById('resetForm').onValid = async (form) => {
      const btn = form.querySelector('[type="submit"]');
      LMS.ui.loading(btn, true, 'Updating...');
      await new Promise(res => setTimeout(res, 900));
      LMS.ui.toast('Your password has been reset. Please log in.', 'success', 'Password updated');
      setTimeout(() => { location.href = 'login.html'; }, 1100);
    };
  }
});
