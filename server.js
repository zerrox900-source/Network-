const express = require('express');
const path = require('path');
const fs = require('fs');
const supabase = require('./supabase');
const usersDb = require('./users_db');
const app = express();
const PORT = process.env.PORT || 3000;

const COURSE_PATH = 'C:\\Users\\Vamp\\Desktop\\Network +\\[@Professor_Technology] — Network+ N10-009 Prep';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/n10-009', express.static(COURSE_PATH));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Lightweight cookie parser middleware
app.use((req, res, next) => {
  const list = {};
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    cookieHeader.split(';').forEach(cookie => {
      const parts = cookie.split('=');
      list[parts.shift().trim()] = decodeURIComponent(parts.join('='));
    });
  }
  req.cookies = list;
  next();
});

// Get authenticated user info
const getAuthUser = (req) => {
  if (req.cookies && req.cookies.admin_session === 'BitWireAdminToken') {
    return { email: 'admin@bitwire.com', fullname: 'المشرف (Admin)', isAdmin: true };
  }
  if (req.cookies && req.cookies.user_session) {
    const user = usersDb.findUser(req.cookies.user_session);
    if (user) {
      return { ...user, isAdmin: false };
    }
  }
  return null;
};

// Admin authentication middleware
const requireAdmin = (req, res, next) => {
  if (req.cookies && req.cookies.admin_session === 'BitWireAdminToken') {
    return next();
  }
  res.redirect('/login');
};

// Regular user/admin authentication middleware to watch videos
const requireUser = (req, res, next) => {
  const user = getAuthUser(req);
  if (user) {
    return next();
  }
  res.redirect('/login?message=locked');
};

// Home - list all courses
app.get('/', async (req, res) => {
  const user = getAuthUser(req);
  const { data: courses } = await supabase
    .from('courses')
    .select('*')
    .order('created_at', { ascending: false });
  res.render('index', { courses: courses || [], user });
});

// Register GET - show signup form
app.get('/register', (req, res) => {
  if (getAuthUser(req)) {
    return res.redirect('/');
  }
  res.render('register', { error: null });
});

// Register POST - handle signup
app.post('/register', (req, res) => {
  const { fullname, email, password } = req.body;
  if (!fullname || !email || !password) {
    return res.render('register', { error: 'يرجى ملء جميع الحقول المطلوبة.' });
  }

  const result = usersDb.addUser(email, password, fullname);
  if (result.success) {
    // Log in automatically
    res.setHeader('Set-Cookie', `user_session=${encodeURIComponent(email.toLowerCase())}; Path=/; HttpOnly; Max-Age=86400; SameSite=Lax`);
    res.redirect('/');
  } else {
    res.render('register', { error: result.error });
  }
});

// Login GET - show form
app.get('/login', (req, res) => {
  if (getAuthUser(req)) {
    return res.redirect('/');
  }
  const message = req.query.message || null;
  res.render('login', { error: null, message });
});

// Login POST - process login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const adminPassword = process.env.ADMIN_PASSWORD || 'BitWireAdmin99';
  const message = req.query.message || null;

  // Check admin first
  if (username === 'admin' && password === adminPassword) {
    res.setHeader('Set-Cookie', 'admin_session=BitWireAdminToken; Path=/; HttpOnly; Max-Age=86400; SameSite=Lax');
    return res.redirect('/admin');
  }

  // Check regular user database
  const user = usersDb.validateUser(username, password);
  if (user) {
    res.setHeader('Set-Cookie', `user_session=${encodeURIComponent(user.email)}; Path=/; HttpOnly; Max-Age=86400; SameSite=Lax`);
    return res.redirect('/');
  } else {
    res.render('login', { error: 'اسم المستخدم أو البريد الإلكتروني أو كلمة المرور غير صحيحة.', message });
  }
});

// Logout GET - clear session
app.get('/logout', (req, res) => {
  res.setHeader('Set-Cookie', [
    'admin_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax',
    'user_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax'
  ]);
  res.redirect('/');
});

// Admin Dashboard GET
app.get('/admin', requireAdmin, async (req, res) => {
  const { data: courses } = await supabase
    .from('courses')
    .select('*')
    .order('created_at', { ascending: false });
  res.render('admin', { courses: courses || [] });
});

// Show add course form
app.get('/add', requireAdmin, (req, res) => {
  res.render('add-course');
});

// Add course
app.post('/add', requireAdmin, async (req, res) => {
  const { title, description, instructor, video_url, image_url, category, duration } = req.body;
  await supabase.from('courses').insert([
    { title, description, instructor, video_url, image_url, category, duration }
  ]);
  res.redirect('/admin');
});

// Watch course (public details page)
app.get('/course/:id', async (req, res) => {
  const user = getAuthUser(req);
  const { data: course } = await supabase
    .from('courses')
    .select('*')
    .eq('id', req.params.id)
    .single();
  if (!course) return res.status(404).send('Course not found');
  
  if (course.video_url && course.video_url.startsWith('/')) {
    // Redirect to local course page which handles its own lock screen
    return res.redirect(course.video_url);
  }
  
  const isLocked = !user;
  res.render('course', { course, isLocked, user });
});

// Delete course
app.post('/delete/:id', requireAdmin, async (req, res) => {
  await supabase.from('courses').delete().eq('id', req.params.id);
  res.redirect('/admin');
});

// ===== Network+ N10-009 Course =====

function scanSections() {
  const manifestPath = path.join(__dirname, 'network_plus_playlist.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const data = fs.readFileSync(manifestPath, 'utf8');
      const sections = JSON.parse(data);
      const videoBase = process.env.VIDEO_BASE_URL || '/n10-009';
      return sections.map(sec => ({
        name: sec.name,
        videos: sec.videos.map(vid => ({
          name: vid.name,
          url: videoBase.startsWith('http') ? `${videoBase}${vid.url}` : `/n10-009${vid.url}`
        }))
      }));
    } catch (e) {
      console.error('Error loading playlist manifest:', e);
    }
  }

  if (!fs.existsSync(COURSE_PATH)) {
    console.warn(`⚠️ Local course path not found: ${COURSE_PATH}. Using mock data for Netlify preview.`);
    return [
      {
        name: "Section 1: Network Architecture (Demo)",
        videos: [
          { name: "1.1 Network Topologies Overview.mp4", url: "/n10-009/demo/1.mp4" },
          { name: "1.2 OSI Model Reference Layer.mp4", url: "/n10-009/demo/2.mp4" }
        ]
      }
    ];
  }
  const entries = fs.readdirSync(COURSE_PATH, { withFileTypes: true });
  const sections = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const sectionPath = path.join(COURSE_PATH, entry.name);
    const videos = fs.readdirSync(sectionPath)
      .filter(f => f.endsWith('.mp4'))
      .map(f => ({
        name: f.replace('.mp4', ''),
        url: `/${encodeURIComponent(entry.name)}/${encodeURIComponent(f)}`
      }));
    if (videos.length === 0) continue;
    sections.push({ name: entry.name, videos });
  }

  return sections;
}

app.get('/network-plus', (req, res) => {
  try {
    const user = getAuthUser(req);
    const sections = scanSections();
    const isLocked = !user;
    res.render('network-plus', { sections, totalVideos: sections.reduce((a, s) => a + s.videos.length, 0), isLocked, user });
  } catch (err) {
    res.status(500).send('Error reading course files: ' + err.message);
  }
});

app.get('/network-plus/play', requireUser, (req, res) => {
  const videoPath = req.query.v;
  if (!videoPath) return res.status(400).send('Missing video path');
  const decodedPath = decodeURIComponent(videoPath);
  const fullPath = path.join(COURSE_PATH, decodedPath);

  if (!fs.existsSync(fullPath)) return res.status(404).send('Video not found');

  const stat = fs.statSync(fullPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = end - start + 1;
    const stream = fs.createReadStream(fullPath, { start, end });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4'
    });
    stream.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes'
    });
    fs.createReadStream(fullPath).pipe(res);
  }
});

app.get('/network-plus/watch', requireUser, (req, res) => {
  const sectionIdx = parseInt(req.query.section) || 0;
  const videoIdx = parseInt(req.query.video) || 0;
  const sections = scanSections();

  if (sectionIdx < 0 || sectionIdx >= sections.length) return res.status(404).send('Section not found');
  const section = sections[sectionIdx];
  if (videoIdx < 0 || videoIdx >= section.videos.length) return res.status(404).send('Video not found');

  const video = section.videos[videoIdx];
  res.render('network-watch', { sections, sectionIdx, videoIdx, video, section });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Course Platform running at http://localhost:${PORT}`);
  });
}

module.exports = app;
