const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const app = express();

const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

let servers = {}; // সার্ভার ডেটা স্টোর করার জন্য

// হোম ও লগইন
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public/login.html')));
app.post('/login', (req, res) => {
    if (req.body.password === 'admin') res.sendFile(path.join(__dirname, 'public/dashboard.html'));
    else res.send("Wrong Password");
});

// সার্ভার তৈরি ও রান করা
app.post('/create_server', upload.single('file'), (req, res) => {
    const { server_name, start_command } = req.body;
    const id = Date.now().toString();
    
    servers[id] = {
        id,
        name: server_name,
        command: start_command,
        status: 'running',
        logs: `[SYSTEM] ${server_name} starting...\n`
    };

    const args = start_command.split(' ');
    const child = spawn(args[0], args.slice(1), { cwd: './uploads/' });

    child.stdout.on('data', (data) => servers[id].logs += data.toString());
    child.stderr.on('data', (data) => servers[id].logs += data.toString());
    child.on('close', () => servers[id].status = 'stopped');

    res.redirect('/?login=success');
});

// ভিডিওর মতো সার্ভার লিস্ট পাঠানো
app.get('/list_servers', (req, res) => {
    const list = Object.values(servers).map(s => ({ id: s.id, name: s.name, status: s.status }));
    res.json(list);
});

// লাইভ লগ পাঠানো
app.get('/get_logs/:id', (req, res) => {
    const id = req.params.id;
    res.json({ logs: servers[id] ? servers[id].logs : "No logs found." });
});

// স্ট্যাটাস
app.get('/system_stats', (req, res) => {
    res.json({ cpu: (Math.random() * 20).toFixed(1), ram: (Math.random() * 40).toFixed(1) });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
