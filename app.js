// Simple front-end demo auth (NOT for production).
// Users are stored in localStorage under key 'p2l_users' as an object keyed by email.
// Logged-in user email stored in 'p2l_session'.

/* ---- helpers ---- */
function readUsers(){
  return JSON.parse(localStorage.getItem('p2l_users') || '{}');
}
function writeUsers(obj){
  localStorage.setItem('p2l_users', JSON.stringify(obj));
}
function setSession(email){
  localStorage.setItem('p2l_session', email);
}
function clearSession(){
  localStorage.removeItem('p2l_session');
}
function getSession(){
  return localStorage.getItem('p2l_session');
}

// Minimal "hash" to avoid plaintext (still not secure)
function simpleHash(str){
  let h=0;
  for(let i=0;i<str.length;i++) h = (h<<5)-h + str.charCodeAt(i);
  return String(h >>> 0);
}

/* ---- Signup ---- */
/* ---- Signup ---- */
function handleSignup(e){
  e.preventDefault();
  const name=document.getElementById('signupName').value.trim();
  const email=document.getElementById('signupEmail').value.trim().toLowerCase();
  const pass=document.getElementById('signupPassword').value;
  const q=document.getElementById('securityQuestion').value;
  const ans=document.getElementById('securityAnswer').value.trim().toLowerCase();
  const avatar=document.querySelector('input[name="signupAvatar"]:checked')?.value || "avatars/default.png";

  if(!email || !pass || pass.length < 6){
    alert('Please provide valid inputs. Password must be at least 6 characters.');
    return false;
  }

  const users = readUsers();
  if(users[email]){
    alert('An account with this email already exists. Please login or use a different email.');
    return false;
  }

  users[email] = {
    name,
    email,
    passHash: simpleHash(pass),
    secQ: q,
    secAHash: simpleHash(ans),
    avatar: avatar
  };

  writeUsers(users);
  setSession(email);
  alert('Account created. You are now logged in.');
  window.location.href = 'dashboard.html';
  return false;
}

/* ---- Login ---- */
/* ---- Login ---- */
function handleLogin(e){
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass = document.getElementById('loginPassword').value;

  const users = readUsers();
  console.log("All users:", users); // debug

  const user = users[email];
  console.log("Looking for email:", email, "Found user:", user); // debug

  if(!user){
    alert('No account found with this email. Please sign up first.');
    return false;
  }

  console.log("Entered pass hash:", simpleHash(pass), "Stored hash:", user.passHash); // debug

  if(user.passHash !== simpleHash(pass)){
    alert('Invalid password. Please try again.');
    return false;
  }

  setSession(email);
  alert(`Login successful. Welcome ${user.name || user.email}!`);
  window.location.href = 'dashboard.html';
  return false;
}


/* ---- Protected Dashboard ---- */
function requireAuth(){
  const email = getSession();
  if(!email){
    // Not logged in — redirect to login
    window.location.href = 'login.html';
    return null;
  }
  const users = readUsers();
  const user = users[email];
  if(!user){
    clearSession();
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

/* ---- Logout ---- */
document.addEventListener('DOMContentLoaded',()=>{
  const logoutBtn = document.getElementById('logoutBtn');
  if(logoutBtn){
    logoutBtn.addEventListener('click', (ev)=>{
      ev.preventDefault();
      clearSession();
      window.location.href = 'index.html';
    });
  }

  // If we're on dashboard page, enforce auth and show greeting.
  if(document.getElementById('dashGreeting')){
    const user = requireAuth();
    if(user){
      document.getElementById('dashGreeting').textContent = `Hello, ${user.name || user.email}`;
      document.getElementById('dashInfo').textContent = `Logged in as ${user.email}. This is a demo dashboard.`;
    }
  }
});

/* ---- Password recovery flow ---- */
function startRecovery(){
  const email = (document.getElementById('recoverEmail') || {}).value;
  if(!email){
    alert('Enter your email first.');
    return;
  }
  const users = readUsers();
  const user = users[email.toLowerCase()];
  if(!user){
    alert('No account found with that email.');
    return;
  }
  // show question
  document.getElementById('stepEmail').style.display = 'none';
  document.getElementById('stepQuestion').style.display = 'block';
  const qMap = {
    pet: "What is your pet's name?",
    city: "In which city were you born?",
    school: "Name of your first school?"
  };
  document.getElementById('questionText').textContent = qMap[user.secQ] || 'Security question';
  // save in session temporary
  sessionStorage.setItem('p2l_recover_email', email.toLowerCase());
}

function completeRecovery(){
  const answer = (document.getElementById('recoverAnswer') || {}).value || '';
  const newPass = (document.getElementById('recoverNewPassword') || {}).value || '';
  const email = sessionStorage.getItem('p2l_recover_email');
  if(!email){
    alert('No recovery session. Start again.');
    window.location.href = 'forgot.html';
    return;
  }
  const users = readUsers();
  const user = users[email];
  if(!user){
    alert('Account disappeared. This should not happen.');
    return;
  }
  if(simpleHash(answer.trim().toLowerCase()) !== user.secAHash){
    alert('Incorrect answer to security question.');
    return;
  }
  if(newPass.length < 6){
    alert('New password must be at least 6 characters.');
    return;
  }
  user.passHash = simpleHash(newPass);
  users[email] = user;
  writeUsers(users);
  sessionStorage.removeItem('p2l_recover_email');
  alert('Password updated. Please login with your new password.');
  window.location.href = 'login.html';
}

/* Expose certain functions for inline usage */
window.handleSignup = handleSignup;
window.handleLogin = handleLogin;
window.startRecovery = startRecovery;
window.completeRecovery = completeRecovery;
