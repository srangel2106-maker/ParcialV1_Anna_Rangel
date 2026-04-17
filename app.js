const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2');

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// ========== CONEXIÓN BASE DE DATOS 1: academico ==========
const academicDB = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root', 
    database: 'academic'
});

// ========== CONEXIÓN BASE DE DATOS 2: repositorio ==========
const repositoryDB = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'repository'
});

academicoDB.connect((err) => {
    if (err) console.error('Error conectando a academic:', err);
    else console.log('✅ Conectado a DB academic');
});

repositorioDB.connect((err) => {
    if (err) console.error('Error conectando a repository:', err);
    else console.log('✅ Conectado a DB repository');
});

// ========== 1. REGISTRAR PROFESSOR (inglés) ==========
app.post('/professor', (req, res) => {
    const { name, email, status } = req.body;
    const sql = 'INSERT INTO professor (name, email, status) VALUES (?, ?, ?)';
    academicoDB.query(sql, [name, email, status], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Professor registered', id: result.insertId });
    });
});

// ========== 2. REGISTRAR THESIS (con validación) ==========
app.post('/thesis', (req, res) => {
    const { title, id_main_tutor, id_co_tutor, autores } = req.body;

    const checkTutorSql = 'SELECT COUNT(*) as count FROM thesis WHERE id_main_tutor = ? AND current_status != "completed"';
    
    repositorioDB.query(checkTutorSql, [id_main_tutor], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (result[0].count >= 3) {
            return res.status(400).json({ error: '❌ Professor already has 3 active theses' });
        }

        const insertTesisSql = 'INSERT INTO thesis (title, id_main_tutor, id_co_tutor, current_status) VALUES (?, ?, ?, "under_review")';
        
        repositorioDB.query(insertTesisSql, [title, id_main_tutor, id_co_tutor || null], (err, tesisResult) => {
            if (err) return res.status(500).json({ error: err.message });
            
            const id_thesis = tesisResult.insertId;

            if (autores && autores.length > 0) {
                const authorSql = 'INSERT INTO author (author_name, id_thesis) VALUES ?';
                const authorValues = autores.map(a => [a, id_thesis]);
                repositorioDB.query(authorSql, [authorValues], (err) => {
                    if (err) console.error('Error inserting authors:', err);
                });
            }

            res.json({ message: '✅ Thesis registered', id_thesis });
        });
    });
});

// ========== 3. CONSULTAR ESTADO DE THESIS ==========
app.get('/thesis/:id', (req, res) => {
    const sql = 'SELECT id_thesis, title, current_status FROM thesis WHERE id_thesis = ?';
    repositorioDB.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        if (result.length === 0) return res.status(404).json({ error: 'Thesis not found' });
        res.json(result[0]);
    });
});

// ========== 4. OBTENER TODOS LOS PROFESSORS ==========
app.get('/professors', (req, res) => {
    academicoDB.query('SELECT id_professor, name FROM professor', (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(result);
    });
});

app.listen(3000, () => {
    console.log('🚀 Server running at http://localhost:3000');
});