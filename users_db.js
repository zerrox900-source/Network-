const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, 'users.json');

// Ensure users.json exists
if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2), 'utf8');
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function getUsers() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2), 'utf8');
}

function findUser(email) {
  const users = getUsers();
  return users.find(u => u.email.toLowerCase() === email.toLowerCase());
}

function addUser(email, password, fullname) {
  const users = getUsers();
  if (findUser(email)) {
    return { success: false, error: 'البريد الإلكتروني مسجل بالفعل.' };
  }

  const newUser = {
    id: Date.now(),
    email: email.toLowerCase(),
    password: hashPassword(password),
    fullname: fullname || '',
    created_at: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);
  return { success: true, user: newUser };
}

function validateUser(email, password) {
  const user = findUser(email);
  if (!user) return false;
  return user.password === hashPassword(password) ? user : false;
}

module.exports = {
  addUser,
  validateUser,
  findUser
};
