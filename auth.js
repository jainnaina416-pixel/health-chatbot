/**
 * EmpathX AI - Standalone Auth Logic
 * Mock Authentication using localStorage
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const tabLogin = document.getElementById('tab-login');
    const tabSignup = document.getElementById('tab-signup');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const authStatus = document.getElementById('auth-status');

    // Tab Switching Logic
    tabLogin.addEventListener('click', () => {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        loginForm.classList.add('active');
        signupForm.classList.remove('active');
        clearStatus();
    });

    tabSignup.addEventListener('click', () => {
        tabSignup.classList.add('active');
        tabLogin.classList.remove('active');
        signupForm.classList.add('active');
        loginForm.classList.remove('active');
        clearStatus();
    });

    function showStatus(message, type) {
        authStatus.textContent = message;
        authStatus.className = `status-message ${type}-msg`;
        authStatus.style.display = 'block';
    }

    function clearStatus() {
        authStatus.textContent = '';
        authStatus.style.display = 'none';
        authStatus.className = 'status-message';
    }

    const API_URL = 'http://localhost:3000/api/auth';

    // Sign Up Logic
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;

        try {
            const response = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Registration failed');

            showStatus(data.message, 'success');
            setTimeout(() => tabLogin.click(), 1500);
        } catch (err) {
            showStatus(err.message, 'error');
        }
    });

    // Login Logic
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Login failed');

            showStatus(data.message, 'success');
            sessionStorage.setItem('token', data.token);
            sessionStorage.setItem('user', JSON.stringify(data.user));

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } catch (err) {
            showStatus(err.message, 'error');
        }
    });
});
